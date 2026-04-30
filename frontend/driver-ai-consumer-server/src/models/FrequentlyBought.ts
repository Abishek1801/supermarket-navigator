import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IFrequentlyBought extends Document {
  productId: Types.ObjectId;
  priority: 'high' | 'normal'; // high for promoted products
  expiresAt?: Date; // For promoted products
}

const FrequentlyBoughtSchema: Schema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  priority: { type: String, enum: ['high', 'normal'], default: 'normal' },
  expiresAt: { type: Date }
}, {
  timestamps: true
});

export default mongoose.model<IFrequentlyBought>('FrequentlyBought', FrequentlyBoughtSchema);

