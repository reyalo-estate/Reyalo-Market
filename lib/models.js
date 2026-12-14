import mongoose from 'mongoose';
const { Schema, model, models } = mongoose;
const id = { type: Schema.Types.ObjectId };
export const User = models.User || model('User', new Schema({ name: String, email: { type: String, unique: true }, password: String,
  phone: String, address: String, role: { type: String, enum: ['customer', 'vendor', 'admin'], default: 'customer' }, approved: Boolean }));
export const Product = models.Product || model('Product', new Schema({ name: String, category: String, description: String, image: String,
  price: { type: Number, min: 1 }, stock: { type: Number, min: 0 }, vendor: { ...id, ref: 'User' }, approved: { type: Boolean, default: false } }));
export const Order = models.Order || model('Order', new Schema({ customer: id, name: String, phone: String, address: String, total: Number,
  items: [{ product: id, vendor: id, name: String, price: Number, qty: Number }],
  subs: [{ vendor: id, status: { type: String, default: 'Processing' }, courier: String, awb: String }],
  status: String }, { timestamps: true }));


const listingFields = {
  paused: Boolean, deleted: Boolean, originalPrice: Number,
  submittedAt: Date, reviewedAt: Date, updatedAt: Date
};
Product.schema.add(listingFields);
export const SampleListing = models.SampleListing || model('SampleListing', new Schema({
  _id: String, name: String, category: String, description: String, image: String,
  price: Number, ...listingFields
}));
