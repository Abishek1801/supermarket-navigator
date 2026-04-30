import mongoose, { Schema, Document } from 'mongoose';

export interface ICart extends Document {
  userId: string;
  products: Array<{
    productId: mongoose.Types.ObjectId;
    quantity: number;
  }>;
  eta: number; // in minutes
}

const CartSchema: Schema = new Schema({
  userId: { type: String, required: true, default: 'user1' },
  products: [{
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, default: 1 }
  }],
  eta: { type: Number, required: true, default: 0 }
}, {
  timestamps: true
});

export default mongoose.model<ICart>('Cart', CartSchema);

