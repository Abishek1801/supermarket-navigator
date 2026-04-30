import express, { Request, Response } from 'express';
import BrandPromotion from '../models/BrandPromotion';

const router = express.Router();

const createSlug = (str: string): string => {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

router.post('/set-brand-discovery', async (req: Request, res: Response) => {
  try {
    const { type, name, brand, discoveryExpires } = req.body;
    
    if (!type || !name || !brand || !discoveryExpires) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const brandPromotion = new BrandPromotion({
      type,
      typeSlug: createSlug(type),
      name,
      nameSlug: createSlug(name),
      brand,
      brandSlug: createSlug(brand),
      promotionExpires: new Date(discoveryExpires),
      discoveryExpires: new Date(discoveryExpires)
    });
    
    await brandPromotion.save();
    
    res.status(201).json(brandPromotion);
  } catch (error) {
    res.status(500).json({ error: 'Failed to set brand discovery' });
  }
});

export default router;

