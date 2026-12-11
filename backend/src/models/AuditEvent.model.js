import mongoose from 'mongoose';
const schema=new mongoose.Schema({actor:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},action:{type:String,required:true,maxlength:180},target:{type:String,maxlength:100},outcome:{type:Number,required:true}},{timestamps:true});schema.index({createdAt:-1});schema.index({actor:1,createdAt:-1});export default mongoose.model('AuditEvent',schema);
