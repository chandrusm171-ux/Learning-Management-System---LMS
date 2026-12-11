import mongoose from 'mongoose';
const schema=new mongoose.Schema({post:{type:mongoose.Schema.Types.ObjectId,ref:'ForumPost',required:true},reporter:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},reason:{type:String,required:true,maxlength:500},status:{type:String,enum:['open','dismissed','hidden'],default:'open'},resolvedBy:{type:mongoose.Schema.Types.ObjectId,ref:'User'},resolvedAt:Date},{timestamps:true});
schema.index({post:1,reporter:1},{unique:true});schema.index({status:1,createdAt:-1});
export default mongoose.model('ForumReport',schema);
