import express, { Request, Response } from 'express';
import UserNotification from '../models/Notification';
import Cart from '../models/Cart';
import Product from '../models/Product';
import mongoose from 'mongoose';

const router = express.Router();

router.get('/get-notification', async (req: Request, res: Response) => {
  try {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const notifications = await UserNotification.find({
      createdAt: { $gte: oneWeekAgo },
      read: false
    })
      .populate('productIds')
      .populate('productId')
      .sort({ createdAt: -1 });
    
    res.json(notifications);
    // Don't delete notifications here - they'll be deleted when user views them
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

router.post('/user-notification-read', async (req: Request, res: Response) => {
  try {
    const { notificationId } = req.body;
    
    if (!notificationId) {
      return res.status(400).json({ error: 'Notification ID is required' });
    }
    
    // Mark as read and delete the notification
    await UserNotification.findByIdAndDelete(notificationId);
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

// Mark all notifications as read (when user opens notification modal)
router.post('/mark-notifications-viewed', async (req: Request, res: Response) => {
  try {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    // Delete all unread notifications from the last week
    const result = await UserNotification.deleteMany({
      createdAt: { $gte: oneWeekAgo },
      read: false
    });
    
    res.json({ success: true, deletedCount: result.deletedCount });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark notifications as viewed' });
  }
});

// Send repeat order notification
router.post('/send-repeat-order-notification', async (req: Request, res: Response) => {
  try {
    const { productIds, message } = req.body;
    
    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return res.status(400).json({ error: 'Product IDs array is required' });
    }
    
    // Verify all products exist
    const products = await Product.find({ _id: { $in: productIds } });
    if (products.length !== productIds.length) {
      return res.status(404).json({ error: 'Some products not found' });
    }
    
    const notification = new UserNotification({
      notificationType: 'repeat_order',
      productIds: productIds,
      message: message || 'Last week you bought these items. Want to add them to your cart?',
      read: false
    });
    
    await notification.save();
    
    res.json({ success: true, notification });
  } catch (error) {
    console.error('Error sending repeat order notification:', error);
    res.status(500).json({ error: 'Failed to send repeat order notification' });
  }
});

// Send sample repeat order notification (hardcoded products: Ground Beef and Spaghetti Pasta)
router.post('/send-sample-repeat-order', async (req: Request, res: Response) => {
  try {
    // Find Ground Beef and Spaghetti Pasta
    const groundBeef = await Product.findOne({ name: 'Ground Beef', brand: 'Tyson' });
    const spaghettiPasta = await Product.findOne({ name: 'Spaghetti Pasta', brand: 'Barilla' });
    
    if (!groundBeef || !spaghettiPasta) {
      return res.status(404).json({ error: 'Required products not found in database' });
    }
    
    const notification = new UserNotification({
      notificationType: 'repeat_order',
      productIds: [groundBeef._id, spaghettiPasta._id],
      message: 'Last week you bought these items. Want to add them to your cart?',
      read: false
    });
    
    await notification.save();
    
    res.json({ success: true, notification });
  } catch (error) {
    console.error('Error sending sample repeat order notification:', error);
    res.status(500).json({ error: 'Failed to send sample repeat order notification' });
  }
});

// Repeat order - add multiple products to cart
router.post('/repeat-order', async (req: Request, res: Response) => {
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
    const baseTime = Math.floor(Math.random() * 2) + 2; // 2-3 minutes
    const timePerItem = Math.floor(Math.random() * 31) + 30; // 30-60 seconds
    const totalItems = cart.products.reduce((sum, p) => sum + (p.quantity || 1), 0);
    cart.eta = baseTime + Math.ceil((totalItems * timePerItem) / 60);
    
    await cart.save();
    
    const populatedCart = await Cart.findById(cart._id).populate('products.productId');
    res.json(populatedCart);
  } catch (error) {
    console.error('Error repeating order:', error);
    res.status(500).json({ error: 'Failed to repeat order' });
  }
});

export default router;

