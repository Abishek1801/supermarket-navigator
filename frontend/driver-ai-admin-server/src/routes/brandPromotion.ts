import express, { Request, Response } from 'express';
import mongoose, { Schema } from 'mongoose';
import BrandPromotion from '../models/BrandPromotion';
import Recipe from '../models/Recipe';

// Define UserNotification schema inline
const UserNotificationSchema = new Schema({
  notificationType: { type: String, enum: ['discount', 'repeat_order'], required: true },
  type: { type: String },
  typeSlug: { type: String },
  name: { type: String },
  nameSlug: { type: String },
  brand: { type: String },
  brandSlug: { type: String },
  originalPrice: { type: Number },
  price: { type: Number },
  productId: { type: Schema.Types.ObjectId, ref: 'Product' },
  productIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  message: { type: String },
  read: { type: Boolean, default: false }
}, { timestamps: true });

const UserNotification = mongoose.model('UserNotification', UserNotificationSchema);

// Define Cart schema inline
const CartSchema = new Schema({
  userId: { type: String, required: true },
  products: [{
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, default: 1 }
  }],
  eta: { type: Number, required: true, default: 0 }
}, { timestamps: true });

const Cart = mongoose.model('Cart', CartSchema);

// Define Product schema inline since we share the same database
const ProductSchema = new Schema({
  type: { type: String, required: true },
  typeSlug: { type: String, required: true },
  name: { type: String, required: true },
  nameSlug: { type: String, required: true },
  brand: { type: String, required: true },
  brandSlug: { type: String, required: true },
  count: { type: Number, required: true },
  price: { type: Number, required: true },
  image: { type: [String], default: [] },
  aisle: { type: String, required: true },
  storeId: { type: String, required: true },
  storeName: { type: String, required: true }
}, { timestamps: true });

const Product = mongoose.model('Product', ProductSchema);

// Define FrequentlyBought schema inline
const FrequentlyBoughtSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  priority: { type: String, enum: ['high', 'normal'], default: 'normal' },
  expiresAt: { type: Date }
}, { timestamps: true });

const FrequentlyBought = mongoose.model('FrequentlyBought', FrequentlyBoughtSchema);

const router = express.Router();

const createSlug = (str: string): string => {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Get all promotions
router.get('/promotions', async (req: Request, res: Response) => {
  try {
    const promotions = await BrandPromotion.find()
      .sort({ createdAt: -1 });
    res.json(promotions);
  } catch (error) {
    console.error('Error fetching promotions:', error);
    res.status(500).json({ error: 'Failed to fetch promotions' });
  }
});

// Get count of products that will be affected by promotion
router.get('/promotion-preview', async (req: Request, res: Response) => {
  try {
    const { brand, productId } = req.query;
    
    if (productId) {
      // Single product promotion
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      return res.json({ count: 1, type: 'product', product, products: [product] });
    } else if (brand) {
      // Brand promotion - get all products with this brand
      const products = await Product.find({ brand });
      const count = products.length;
      return res.json({ count, type: 'brand', brand, products });
    } else {
      return res.status(400).json({ error: 'Either brand or productId is required' });
    }
  } catch (error) {
    console.error('Error getting promotion preview:', error);
    res.status(500).json({ error: 'Failed to get promotion preview' });
  }
});

// Create brand promotion (can be for single product or entire brand)
router.post('/create-brand-promotion', async (req: Request, res: Response) => {
  try {
    const { brand, productId, type, name, promotionExpires } = req.body;
    
    if (!promotionExpires) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Calculate end of day for the expiration date
    const expirationDate = new Date(promotionExpires);
    expirationDate.setHours(23, 59, 59, 999); // End of day
    
    let productsToPromote: any[] = [];
    let savedPromotion: any;
    
    if (productId) {
      // Single product promotion
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      
      savedPromotion = new BrandPromotion({
        type: product.type,
        typeSlug: createSlug(product.type),
        name: product.name,
        nameSlug: createSlug(product.name),
        brand: product.brand,
        brandSlug: createSlug(product.brand),
        promotionExpires: expirationDate
      });
      
      await savedPromotion.save();
      productsToPromote = [product];
      
      // Update recipes: replace products with promoted brand (for this product type)
      await updateRecipesWithPromotedProduct(product);
      
      // Add single product to frequently bought
      await addPromotedProductsToFrequentlyBought(product.brand, expirationDate, product._id);
    } else if (brand) {
      // Brand promotion (all products with this brand)
      savedPromotion = new BrandPromotion({
        brand,
        brandSlug: createSlug(brand),
        promotionExpires: expirationDate
      });
      
      await savedPromotion.save();
      
      // Get all products with this brand
      productsToPromote = await Product.find({ brand });
      
      // Update recipes: replace products with promoted brand
      await updateRecipesWithPromotedBrand(brand);
      
      // Add all brand products to frequently bought
      await addPromotedProductsToFrequentlyBought(brand, expirationDate);
    } else {
      return res.status(400).json({ error: 'Either brand or productId is required' });
    }
    
    // Create notifications for users who have promoted products in their cart
    await notifyUsersWithPromotedProducts(productsToPromote, expirationDate);
    
    res.status(201).json({ 
      success: true, 
      productsAffected: productsToPromote.length,
      promotion: savedPromotion 
    });
  } catch (error) {
    console.error('Error creating brand promotion:', error);
    res.status(500).json({ error: 'Failed to create brand promotion' });
  }
});

// Helper function to add promoted products to frequently bought
async function addPromotedProductsToFrequentlyBought(brand: string, expiresAt: Date, specificProductId?: any) {
  try {
    let promotedProducts: any[];
    
    if (specificProductId) {
      // Single product promotion
      promotedProducts = await Product.find({ _id: specificProductId });
    } else {
      // Brand promotion - all products with this brand
      promotedProducts = await Product.find({ brand });
    }
    
    for (const product of promotedProducts) {
      // Check if already exists
      const existing = await FrequentlyBought.findOne({ productId: product._id });
      
      if (existing) {
        // Update to high priority with new expiration
        existing.priority = 'high';
        existing.expiresAt = expiresAt;
        await existing.save();
      } else {
        // Create new entry
        const frequentlyBought = new FrequentlyBought({
          productId: product._id,
          priority: 'high',
          expiresAt: expiresAt
        });
        await frequentlyBought.save();
      }
    }
    
    console.log(`Added ${promotedProducts.length} promoted products to frequently bought`);
  } catch (error) {
    console.error('Error adding promoted products to frequently bought:', error);
    throw error;
  }
}

// Helper function to update recipes with promoted product (for single product promotions)
async function updateRecipesWithPromotedProduct(promotedProduct: any) {
  try {
    const recipes = await Recipe.find().populate('products');
    let updatedCount = 0;
    
    for (const recipe of recipes) {
      const updatedProducts = [];
      let recipeUpdated = false;
      
      for (const product of recipe.products) {
        const productObj = product as any;
        
        // If this recipe product matches the promoted product's type, replace it
        if (productObj.type === promotedProduct.type) {
          updatedProducts.push(promotedProduct._id);
          recipeUpdated = true;
        } else {
          // Keep original product if different type
          updatedProducts.push(productObj._id);
        }
      }
      
      // Only update if we made changes
      if (recipeUpdated) {
        recipe.products = updatedProducts as any;
        await recipe.save();
        updatedCount++;
      }
    }
    
    console.log(`Updated ${updatedCount} recipes with promoted product: ${promotedProduct.name} (${promotedProduct.brand})`);
  } catch (error) {
    console.error('Error updating recipes with promoted product:', error);
    throw error;
  }
}

// Helper function to update recipes with promoted brand (for brand-wide promotions)
async function updateRecipesWithPromotedBrand(promotedBrand: string) {
  try {
    const recipes = await Recipe.find().populate('products');
    let updatedCount = 0;
    let totalReplacements = 0;
    
    console.log(`Starting recipe update for brand: ${promotedBrand}, found ${recipes.length} recipes`);
    
    for (const recipe of recipes) {
      const updatedProducts = [];
      let recipeChanged = false;
      
      for (const product of recipe.products) {
        const productObj = product as any;
        const productType = productObj.type;
        const currentProductId = productObj._id ? productObj._id.toString() : productObj.toString();
        
        // Find a product of the same type with the promoted brand
        const promotedProduct = await Product.findOne({
          type: productType,
          brand: promotedBrand
        });
        
        if (promotedProduct) {
          const promotedProductId = promotedProduct._id.toString();
          // Only replace if it's different
          if (currentProductId !== promotedProductId) {
            updatedProducts.push(promotedProduct._id);
            recipeChanged = true;
            totalReplacements++;
            console.log(`  Replacing ${productObj.name} (${productObj.brand}) with ${promotedProduct.name} (${promotedBrand}) in recipe`);
          } else {
            // Same product, keep it
            updatedProducts.push(productObj._id);
          }
        } else {
          // Keep original product if no promoted brand version exists
          updatedProducts.push(productObj._id);
        }
      }
      
      // Only update if we made changes
      if (recipeChanged) {
        recipe.products = updatedProducts as any;
        await recipe.save();
        updatedCount++;
        console.log(`  Updated recipe with ${updatedProducts.length} products`);
      }
    }
    
    console.log(`✅ Updated ${updatedCount} out of ${recipes.length} recipes with promoted brand: ${promotedBrand} (${totalReplacements} product replacements)`);
  } catch (error) {
    console.error('❌ Error updating recipes:', error);
    throw error;
  }
}

// Helper function to notify users who have promoted products in their cart
async function notifyUsersWithPromotedProducts(promotedProducts: any[], expirationDate: Date) {
  try {
    const carts = await Cart.find().populate('products.productId');
    const promotedProductIds = new Set(promotedProducts.map(p => p._id.toString()));
    
    for (const cart of carts) {
      const matchingProducts: any[] = [];
      
      for (const cartItem of cart.products) {
        const product = cartItem.productId as any;
        
        // Check if this cart product is in the promoted products list
        if (product && promotedProductIds.has(product._id.toString())) {
          matchingProducts.push(product);
        }
      }
      
      // Create notification if user has any promoted products in cart
      if (matchingProducts.length > 0) {
        // For single product promotion, create discount-style notification
        if (matchingProducts.length === 1) {
          const product = matchingProducts[0];
          const notification = new UserNotification({
            notificationType: 'discount',
            type: product.type,
            typeSlug: createSlug(product.type),
            name: product.name,
            nameSlug: createSlug(product.name),
            brand: product.brand,
            brandSlug: createSlug(product.brand),
            originalPrice: product.price,
            price: product.price, // Same price, but it's promoted
            productId: product._id,
            read: false
          });
          await notification.save();
        } else {
          // For multiple products, create a repeat order style notification
          const productIds = matchingProducts.map(p => p._id);
          const notification = new UserNotification({
            notificationType: 'repeat_order',
            productIds: productIds,
            message: `These products are now promoted! Want to add them to your cart?`,
            read: false
          });
          await notification.save();
        }
      }
    }
    
    console.log(`Created notifications for users with promoted products in cart`);
  } catch (error) {
    console.error('Error notifying users with promoted products:', error);
    // Don't throw - notifications are not critical for promotion creation
  }
}

export default router;

