import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  platformFee: { type: Number, default: 0 },
  instructorEarning: { type: Number, default: 0 },
  gateway: { type: String, enum: ['razorpay', 'stripe', 'free'], required: true },
  gatewayOrderId: { type: String },
  gatewayPaymentId: { type: String },
  status: { type: String, enum: ['pending', 'completed', 'failed', 'refunded'], default: 'pending' },
  purchaseKey: { type: String },
  mode: { type: String, enum: ['test','live'] },
  amountMinor: Number,
  feeMinor: Number,
  refundedMinor: { type: Number, default: 0 },
  refundedAt: { type: Date },
  refundReason: { type: String, default: '' },
}, { timestamps: true });

paymentSchema.index({purchaseKey:1},{unique:true,sparse:true});
paymentSchema.index({gatewayOrderId:1,mode:1},{unique:true,partialFilterExpression:{gatewayOrderId:{$type:'string'},mode:{$type:'string'}}});
paymentSchema.index({gatewayPaymentId:1,mode:1},{unique:true,partialFilterExpression:{gatewayPaymentId:{$type:'string'},mode:{$type:'string'}}});
paymentSchema.index({student:1,createdAt:-1});
export default mongoose.model('Payment', paymentSchema);