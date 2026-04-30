import mongoose, { Schema, Document } from 'mongoose';

export interface IDiscount extends Document {
  type: string;
  typeSlug: string;
  name: string;
  nameSlug: string;
  brand: string;
  brandSlug: string;
  originalPrice: number;
  price: number;
}

const DiscountSchema: Schema = new Schema({
  type: { type: String, required: true },
  typeSlug: { type: String, required: true },
  name: { type: String, required: true },
  nameSlug: { type: String, required: true },
  brand: { type: String, required: true },
  brandSlug: { type: String, required: true },
  originalPrice: { type: Number, required: true },
  price: { type: Number, required: true }
}, {
  timestamps: true
});

export default mongoose.model<IDiscount>('Discount', DiscountSchema);

