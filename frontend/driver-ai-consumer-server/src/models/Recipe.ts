import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IRecipe extends Document {
  name: string;
  images?: string[];
  products: Types.ObjectId[];
}

const RecipeSchema: Schema = new Schema({
  name: { type: String, required: true },
  images: { type: [String], default: [] },
  products: [{ type: Schema.Types.ObjectId, ref: 'Product', required: true }]
}, {
  timestamps: true
});

export default mongoose.model<IRecipe>('Recipe', RecipeSchema);

