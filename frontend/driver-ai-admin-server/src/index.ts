import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/database';
import brandDiscoveryRoutes from './routes/brandDiscovery';
import brandPromotionRoutes from './routes/brandPromotion';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3003;

app.use(cors());
app.use(express.json());

// Routes
app.use(brandDiscoveryRoutes);
app.use(brandPromotionRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`DAI Admin Server running on port ${PORT}`);
  });
});

