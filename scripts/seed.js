import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Product } from '../lib/models.js';
await mongoose.connect(process.env.MONGODB_URI);
const user = async (email, name, role) => User.findOneAndUpdate({ email }, { $setOnInsert: { name, role, approved: true, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10) } }, { upsert: true, new: true });
await user(process.env.ADMIN_EMAIL, 'Super Admin', 'admin');
const v = await user('vendor@example.com', 'Demo Vendor', 'vendor');
if (!await Product.exists({})) await Product.insertMany([['Aloe Vera Gel', 'Skincare', 199], ['Herbal Hair Oil', 'Haircare', 249], ['Copper Bottle', 'Home & Kitchen', 599]]
  .map(([name, category, price]) => ({ name, category, price, stock: 20, description: 'Demo product', vendor: v._id, approved: true })));
await mongoose.disconnect();
console.log('Seeded');
