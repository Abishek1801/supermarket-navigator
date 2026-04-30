import mongoose, { Schema, Document } from 'mongoose';

export interface IBrandPromotion extends Document {
  type?: string;
  typeSlug?: string;
  name?: string;
  nameSlug?: string;
  brand: string;
  brandSlug: string;
  promotionExpires: Date;
  discoveryExpires?: Date;
}

const BrandPromotionSchema: Schema = new Schema({
  type: { type: String },
  typeSlug: { type: String },
  name: { type: String },
  nameSlug: { type: String },
  brand: { type: String, required: true },
  brandSlug: { type: String, required: true },
  promotionExpires: { type: Date, required: true },
  discoveryExpires: { type: Date }
}, {
  timestamps: true
});

export default mongoose.model<IBrandPromotion>('BrandPromotion', BrandPromotionSchema);

