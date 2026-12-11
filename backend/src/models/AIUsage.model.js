import mongoose from 'mongoose';
const schema=new mongoose.Schema({user:{type:mongoose.Schema.Types.ObjectId,required:true},day:{type:String,required:true},count:{type:Number,default:0},expiresAt:{type:Date,required:true}});schema.index({user:1,day:1},{unique:true});schema.index({expiresAt:1},{expireAfterSeconds:0});export default mongoose.model('AIUsage',schema);
