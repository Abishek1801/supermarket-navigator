import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/database';
import recipeRoutes from './routes/recipe';
import notificationRoutes from './routes/notification';
import etaRoutes from './routes/eta';
import cartRoutes from './routes/cart';
import frequentlyBoughtRoutes from './routes/frequentlyBought';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Routes
app.use(recipeRoutes);
app.use(notificationRoutes);
app.use(etaRoutes);
app.use(cartRoutes);
app.use(frequentlyBoughtRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`DAI Consumer Server running on port ${PORT}`);
  });
});

