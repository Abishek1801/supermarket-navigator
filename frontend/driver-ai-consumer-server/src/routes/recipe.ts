import express, { Request, Response } from 'express';
import Recipe from '../models/Recipe';

const router = express.Router();

router.get('/recipe', async (req: Request, res: Response) => {
  try {
    const recipes = await Recipe.find().populate('products');
    res.json(recipes);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch recipes' });
  }
});

export default router;

