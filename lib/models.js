import {accountIndexes} from './accountIndexes.js';
import {vendorFields} from './vendorProfile.js';
import mongoose from 'mongoose';
const { Schema, model, models } = mongoose;
const id = { type: Schema.Types.ObjectId };
// Refresh older schemas retained by the Next development server during hot reload.
if(process.env.NODE_ENV==='development'){
  for(const name of ['Product','SampleListing']){
    if(models[name]&&!models[name].schema.path('bv'))mongoose.deleteModel(name);
  }
  if(models.User&&(models.User.schema.path('email').options.unique||!models.User.schema.path('privateProof')))mongoose.deleteModel('User');
  if(models.Order&&!models.Order.schema.path('items.couponId'))mongoose.deleteModel('Order');
}
const userSchema=new Schema({ name: String, email: String, password: String,
  refCode:{type:String,unique:true,sparse:true},sponsor:id,adult:Boolean,ageConfirmedAt:Date,frozen:Boolean,sessionVersion:Number,
  logins:{type:Array,select:false},twoFactor:Boolean,otpBlockedUntil:Number,otpFailures:Number,otpSecret:{type:String,select:false},
  identityType:String,proofId:String,documentConsentAt:Date,privateProof:{type:String,select:false},
  ...vendorFields, declineReason:String, role: { type: String, enum: ['customer', 'vendor', 'admin'], default: 'customer' }, approved: Boolean });
for(const {key,options} of accountIndexes)userSchema.index(key,options);
export const User=models.User||model('User',userSchema);
const listingFields = {
  bv:Number,
  image2:String,image3:String,image4:String,
  photoBytes2:{type:Buffer,select:false},photoBytes3:{type:Buffer,select:false},photoBytes4:{type:Buffer,select:false},
  video:String, photoBytes:{type:Buffer,select:false}, videoBytes:{type:Buffer,select:false},
  paused: Boolean, deleted: Boolean, originalPrice: Number,
  submittedAt: Date, reviewedAt: Date, updatedAt: Date
};

export const Product = models.Product || model('Product', new Schema({ ...listingFields,name: String, category: String, description: String, image: String,
  price: { type: Number, min: 1 }, stock: { type: Number, min: 0 }, vendor: { ...id, ref: 'User' }, approved: { type: Boolean, default: false } }));
const orderSchema = new Schema({ customer: id, name: String, phone: String, address: String, total: Number,
  returnState:String,recovery:Number,plan:Schema.Types.Mixed,sponsor:id,commissionRate:Number,deliveredAt:Date,
  items: [{ couponId:id,couponCode:String,couponDiscount:Number,basePrice:Number,bv:Number,mrp:Number,back:Number,product: id, vendor: id, name: String, price: Number, qty: Number }],
  subs: [{ vendor: id, status: { type: String, default: 'Processing' }, courier: String, awb: String }],
  payouts:[{_id:false,recovery:Number,vendor:id,store:String,total:Number,commission:Number,payoutAmount:Number,settlement:String,settledAt:Date,settledBy:id}],
  direct:Boolean,adminCollected:Boolean,payoutAmount:Number,store:String,upiId:String,expiresAt:Date,
  paymentProof:{type:Buffer,select:false},hasProof:Boolean,
  utr:{type:String,unique:true,sparse:true},payer:String,paid:Number,submittedAt:Date,
  vendorConfirmedAt:Date,vendorConfirmedBy:id,
  verifiedAt:Date,verifiedBy:id,reason:String,commission:Number,settledAt:Date,settledBy:id,settlement:String,
  status: String }, { timestamps: true });
orderSchema.index({customer:1},{unique:true,partialFilterExpression:{direct:true,status:'Pending Payment'}});
orderSchema.index({'items.couponId':1,status:1,customer:1});
orderSchema.index({direct:1,status:1,expiresAt:1});
export const Order = models.Order || model('Order',orderSchema);


export const SampleListing = models.SampleListing || model('SampleListing', new Schema({
  _id: String, name: String, category: String, description: String, image: String,
  price: Number, ...listingFields
}));

const reviewSchema=new Schema({
  product:{type:String,required:true},customer:{...id,required:true},
  author:String,rating:{type:Number,required:true,min:1,max:5},
  comment:{type:String,required:true,maxlength:1000},image:String,
  photoBytes:{type:Buffer,select:false}
},{timestamps:true});
reviewSchema.index({product:1,customer:1},{unique:true});
reviewSchema.index({product:1,updatedAt:-1,_id:-1});
export const Review=models.Review||model('Review',reviewSchema);
