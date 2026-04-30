import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IUserNotification extends Document {
  notificationType: 'discount' | 'repeat_order';
  // For discount notifications
  type?: string;
  typeSlug?: string;
  name?: string;
  nameSlug?: string;
  brand?: string;
  brandSlug?: string;
  originalPrice?: number;
  price?: number;
  productId?: Types.ObjectId;
  // For repeat order notifications
  productIds?: Types.ObjectId[];
  message?: string;
  read: boolean;
}

const UserNotificationSchema: Schema = new Schema({
  notificationType: { type: String, enum: ['discount', 'repeat_order'], required: true },
  // Discount fields (optional)
  type: { type: String },
  typeSlug: { type: String },
  name: { type: String },
  nameSlug: { type: String },
  brand: { type: String },
  brandSlug: { type: String },
  originalPrice: { type: Number },
  price: { type: Number },
  productId: { type: Schema.Types.ObjectId, ref: 'Product' },
  // Repeat order fields (optional)
  productIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  message: { type: String },
  read: { type: Boolean, default: false }
}, {
  timestamps: true
});

export default mongoose.model<IUserNotification>('UserNotification', UserNotificationSchema);

