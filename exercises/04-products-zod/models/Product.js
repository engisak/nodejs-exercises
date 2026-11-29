import mongoose from 'mongoose';

// Zod validates the request; the schema is the last line of defence for the database
const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    inStock: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false }
);

const Product = mongoose.model('Product', productSchema);
export default Product;
