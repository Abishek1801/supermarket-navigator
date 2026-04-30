import express, { Request, Response } from 'express';
import mongoose, { Schema } from 'mongoose';
import Product from '../models/Product';

// Define FrequentlyBought schema inline
const FrequentlyBoughtSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  priority: { type: String, enum: ['high', 'normal'], default: 'normal' },
  expiresAt: { type: Date }
}, { timestamps: true });

const FrequentlyBought = mongoose.model('FrequentlyBought', FrequentlyBoughtSchema);

// Define BrandPromotion schema inline
const BrandPromotionSchema = new Schema({
  brand: { type: String, required: true },
  brandSlug: { type: String, required: true },
  promotionExpires: { type: Date, required: true }
}, { timestamps: true });
const BrandPromotion = mongoose.model('BrandPromotion', BrandPromotionSchema);

const router = express.Router();

// Get frequently bought products
// Priority: 1. Promoted products (high priority, not expired) 2. Normal frequently bought
router.get('/frequently-bought', async (req: Request, res: Response) => {
  try {
    const now = new Date();
    
    // Get all active brand promotions
    const activePromotions = await BrandPromotion.find({
      promotionExpires: { $gte: now }
    });
    
    const promotedBrands = activePromotions.map(p => p.brand);
    
    // Get promoted products (high priority, not expired)
    const promotedProducts = await FrequentlyBought.find({
      priority: 'high',
      $or: [
        { expiresAt: { $gte: now } },
        { expiresAt: null }
      ]
    })
      .populate('productId')
      .sort({ createdAt: -1 })
      .limit(20);
    
    // Get normal frequently bought products
    const normalProducts = await FrequentlyBought.find({
      priority: 'normal',
      $or: [
        { expiresAt: { $gte: now } },
        { expiresAt: null }
      ]
    })
      .populate('productId')
      .sort({ createdAt: -1 })
      .limit(20);
    
    // Combine: promoted first, then normal
    const allProducts: any[] = [];
    
    // Add promoted products
    promotedProducts.forEach((item: any) => {
      if (item.productId && promotedBrands.includes(item.productId.brand)) {
        allProducts.push(item.productId);
      }
    });
    
    // Add normal products (avoid duplicates)
    const addedProductIds = new Set(allProducts.map((p: any) => p._id.toString()));
    normalProducts.forEach((item: any) => {
      if (item.productId && !addedProductIds.has(item.productId._id.toString())) {
        allProducts.push(item.productId);
      }
    });
    
    res.json(allProducts.slice(0, 5)); // Return max 5
  } catch (error) {
    console.error('Error fetching frequently bought products:', error);
    res.status(500).json({ error: 'Failed to fetch frequently bought products' });
  }
});

export default router;

