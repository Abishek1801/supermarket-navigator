import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IRecipe extends Document {
  products: Types.ObjectId[];
}

const RecipeSchema: Schema = new Schema({
  products: [{ type: Schema.Types.ObjectId, ref: 'Product', required: true }]
}, {
  timestamps: true
});

export default mongoose.model<IRecipe>('Recipe', RecipeSchema);

