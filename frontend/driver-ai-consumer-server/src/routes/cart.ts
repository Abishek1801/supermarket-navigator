import express, { Request, Response } from 'express';
import mongoose from 'mongoose';
import Cart from '../models/Cart';
import Product from '../models/Product';

const router = express.Router();

// Get cart
router.get('/get-cart', async (req: Request, res: Response) => {
  try {
    const userId = 'user1'; // No auth for now
    let cart = await Cart.findOne({ userId }).populate('products.productId');
    
    if (!cart) {
      cart = new Cart({ userId, products: [], eta: 0 });
      await cart.save();
    }
    
    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

// Add multiple products to cart (for repeat order)
router.post('/add-multiple-to-cart', async (req: Request, res: Response) => {
  try {
    const userId = 'user1';
    const { productIds } = req.body;
    
    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return res.status(400).json({ error: 'Product IDs array is required' });
    }
    
    // Verify all products exist
    const products = await Product.find({ _id: { $in: productIds } });
    if (products.length !== productIds.length) {
      return res.status(404).json({ error: 'Some products not found' });
    }
    
    let cart = await Cart.findOne({ userId });
    
    if (!cart) {
      cart = new Cart({ userId, products: [], eta: 0 });
    }
    
    // Add all products to cart
    for (const productId of productIds) {
      const existingProductIndex = cart.products.findIndex(
        (p: any) => {
          const existingId = p.productId instanceof mongoose.Types.ObjectId 
            ? p.productId.toString() 
            : p.productId?._id?.toString() || p.productId?.toString();
          return existingId === productId.toString();
        }
      );
      
      if (existingProductIndex >= 0) {
        cart.products[existingProductIndex].quantity += 1;
      } else {
        cart.products.push({ productId, quantity: 1 });
      }
    }
    
    // Calculate ETA
    const baseTime = Math.floor(Math.random() * 2) + 2;
    const timePerItem = Math.floor(Math.random() * 31) + 30;
    const totalItems = cart.products.reduce((sum, p) => sum + (p.quantity || 1), 0);
    cart.eta = baseTime + Math.ceil((totalItems * timePerItem) / 60);
    
    await cart.save();
    
    const populatedCart = await Cart.findById(cart._id).populate('products.productId');
    res.json(populatedCart);
  } catch (error) {
    console.error('Error adding multiple products to cart:', error);
    res.status(500).json({ error: 'Failed to add products to cart' });
  }
});

// Add to cart
router.post('/add-to-cart', async (req: Request, res: Response) => {
  try {
    const userId = 'user1';
    const { productId, quantity = 1 } = req.body;
    
    if (!productId) {
      return res.status(400).json({ error: 'Product ID is required' });
    }
    
    // Verify product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    let cart = await Cart.findOne({ userId });
    
    if (!cart) {
      cart = new Cart({ userId, products: [], eta: 0 });
    }
    
    // Check if product already in cart - need to compare ObjectIds properly
    const existingProductIndex = cart.products.findIndex(
      (p: any) => {
        const existingId = p.productId instanceof mongoose.Types.ObjectId 
          ? p.productId.toString() 
          : p.productId?._id?.toString() || p.productId?.toString();
        return existingId === productId.toString();
      }
    );
    
    if (existingProductIndex >= 0) {
      cart.products[existingProductIndex].quantity += quantity;
    } else {
      cart.products.push({ productId, quantity });
    }
    
    // Calculate ETA more realistically: base time + time per item
    // Base time: 2-3 minutes, then 30-60 seconds per additional item
    const baseTime = Math.floor(Math.random() * 2) + 2; // 2-3 minutes
    const timePerItem = Math.floor(Math.random() * 31) + 30; // 30-60 seconds
    const totalItems = cart.products.reduce((sum, p) => sum + (p.quantity || 1), 0);
    cart.eta = baseTime + Math.ceil((totalItems * timePerItem) / 60); // Convert seconds to minutes
    
    await cart.save();
    
    const populatedCart = await Cart.findById(cart._id).populate('products.productId');
    res.json(populatedCart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add to cart' });
  }
});

// Update cart item quantity
router.post('/update-cart-quantity', async (req: Request, res: Response) => {
  try {
    const userId = 'user1';
    const { productId, quantity } = req.body;
    
    if (!productId || quantity === undefined) {
      return res.status(400).json({ error: 'Product ID and quantity are required' });
    }
    
    if (quantity < 0) {
      return res.status(400).json({ error: 'Quantity cannot be negative' });
    }
    
    let cart = await Cart.findOne({ userId });
    
    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }
    
    const existingProductIndex = cart.products.findIndex(
      (p: any) => {
        const existingId = p.productId instanceof mongoose.Types.ObjectId 
          ? p.productId.toString() 
          : p.productId?._id?.toString() || p.productId?.toString();
        return existingId === productId.toString();
      }
    );
    
    if (existingProductIndex >= 0) {
      if (quantity === 0) {
        // Remove item if quantity is 0
        cart.products.splice(existingProductIndex, 1);
      } else {
        cart.products[existingProductIndex].quantity = quantity;
      }
    } else if (quantity > 0) {
      // Add new item if it doesn't exist and quantity > 0
      cart.products.push({ productId, quantity });
    }
    
    // Calculate ETA
    const baseTime = Math.floor(Math.random() * 2) + 2;
    const timePerItem = Math.floor(Math.random() * 31) + 30;
    const totalItems = cart.products.reduce((sum, p) => sum + (p.quantity || 1), 0);
    cart.eta = baseTime + Math.ceil((totalItems * timePerItem) / 60);
    
    await cart.save();
    
    const populatedCart = await Cart.findById(cart._id).populate('products.productId');
    res.json(populatedCart);
  } catch (error) {
    console.error('Error updating cart quantity:', error);
    res.status(500).json({ error: 'Failed to update cart quantity' });
  }
});

// Search products
router.get('/search-product', async (req: Request, res: Response) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query is required' });
    }
    
    const searchQuery = q.toString().toLowerCase();
    
    const products = await Product.find({
      $or: [
        { name: { $regex: searchQuery, $options: 'i' } },
        { nameSlug: { $regex: searchQuery, $options: 'i' } },
        { type: { $regex: searchQuery, $options: 'i' } },
        { typeSlug: { $regex: searchQuery, $options: 'i' } },
        { brand: { $regex: searchQuery, $options: 'i' } },
        { brandSlug: { $regex: searchQuery, $options: 'i' } }
      ]
    }).limit(50);
    
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: 'Failed to search products' });
  }
});

export default router;

