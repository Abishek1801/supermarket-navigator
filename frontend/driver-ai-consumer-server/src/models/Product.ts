import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  type: string;
  typeSlug: string;
  name: string;
  nameSlug: string;
  brand: string;
  brandSlug: string;
  count: number;
  price: number;
  image: string[];
  aisle: string;
  storeId: string;
  storeName: string;
}

const ProductSchema: Schema = new Schema({
  type: { type: String, required: true },
  typeSlug: { type: String, required: true },
  name: { type: String, required: true },
  nameSlug: { type: String, required: true },
  brand: { type: String, required: true },
  brandSlug: { type: String, required: true },
  count: { type: Number, required: true },
  price: { type: Number, required: true },
  image: { type: [String], default: [] },
  aisle: { type: String, required: true },
  storeId: { type: String, required: true },
  storeName: { type: String, required: true }
}, {
  timestamps: true
});

export default mongoose.model<IProduct>('Product', ProductSchema);

