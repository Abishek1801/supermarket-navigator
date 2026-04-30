import express, { Request, Response } from 'express';
import mongoose, { Schema } from 'mongoose';
import Discount from '../models/Discount';
import UserNotification from '../models/UserNotification';

const router = express.Router();

const createSlug = (str: string): string => {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Define Cart and Product schemas inline since we share the same database
const CartSchema = new Schema({
  userId: { type: String, required: true },
  products: [{
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, default: 1 }
  }],
  eta: { type: Number, required: true, default: 0 }
}, { timestamps: true });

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

const Cart = mongoose.model('Cart', CartSchema);
const Product = mongoose.model('Product', ProductSchema);

// Get all discounts
router.get('/discounts', async (req: Request, res: Response) => {
  try {
    const discounts = await Discount.find()
      .sort({ createdAt: -1 });
    res.json(discounts);
  } catch (error) {
    console.error('Error fetching discounts:', error);
    res.status(500).json({ error: 'Failed to fetch discounts' });
  }
});

router.post('/create-discount', async (req: Request, res: Response) => {
  try {
    const { type, name, brand, originalPrice, price } = req.body;
    
    if (!type || !name || !brand || originalPrice === undefined || price === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const discount = new Discount({
      type,
      typeSlug: createSlug(type),
      name,
      nameSlug: createSlug(name),
      brand,
      brandSlug: createSlug(brand),
      originalPrice,
      price
    });
    
    await discount.save();
    
    // Update product price in database
    await Product.updateMany(
      { type, name, brand },
      { $set: { price } }
    );
    
    // Check if this product is in any user's cart and create notifications
    await checkCartsAndNotify(type, name, brand, originalPrice, price);
    
    res.status(201).json(discount);
  } catch (error) {
    console.error('Error creating discount:', error);
    res.status(500).json({ error: 'Failed to create discount' });
  }
});

// Helper function to check carts and create notifications
async function checkCartsAndNotify(type: string, name: string, brand: string, originalPrice: number, price: number) {
  try {
    const carts = await Cart.find().populate('products.productId');
    
    for (const cart of carts) {
      for (const cartItem of cart.products) {
        const product = cartItem.productId as any;
        
        // Check if the discounted product matches this cart item
        if (product && 
            product.type === type && 
            product.name === name && 
            product.brand === brand) {
          
          // Create notification for this user - product is already in cart
          const notification = new UserNotification({
            notificationType: 'discount',
            type,
            typeSlug: createSlug(type),
            name,
            nameSlug: createSlug(name),
            brand,
            brandSlug: createSlug(brand),
            originalPrice,
            price,
            productId: product._id,
            message: `This item in your cart got less in value! Original: $${originalPrice} → Now: $${price}`,
            read: false
          });
          
          await notification.save();
          break; // Only create one notification per cart
        }
      }
    }
  } catch (error) {
    console.error('Error checking carts and creating notifications:', error);
    throw error;
  }
}

export default router;

