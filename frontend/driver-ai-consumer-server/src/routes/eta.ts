import express, { Request, Response } from 'express';

const router = express.Router();

interface ETAItem {
  Type: string;
  Name: string;
  Brand: string;
  'Original-price': number;
  Price: number;
}

router.post('/calculate-eta', async (req: Request, res: Response) => {
  try {
    const items: ETAItem[] = req.body;
    
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Invalid input: expected array of items' });
    }
    
    // Simple ETA calculation: 2 minutes per item, minimum 5 minutes
    const etaMinutes = Math.max(5, items.length * 2);
    
    res.json({
      Eta: `${etaMinutes} min`
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to calculate ETA' });
  }
});

export default router;

