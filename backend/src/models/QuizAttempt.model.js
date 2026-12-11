import mongoose from 'mongoose';
const schema=new mongoose.Schema({quiz:{type:mongoose.Schema.Types.ObjectId,ref:'Quiz',required:true},course:{type:mongoose.Schema.Types.ObjectId,ref:'Course',required:true},student:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},number:{type:Number,required:true},status:{type:String,enum:['active','submitted','expired'],default:'active'},expiresAt:{type:Date,required:true},passingScore:Number,questions:{type:[mongoose.Schema.Types.Mixed],select:false},result:mongoose.Schema.Types.Mixed,submittedAt:Date},{timestamps:true});
schema.index({quiz:1,student:1,number:1},{unique:true});
schema.index({student:1,course:1,createdAt:-1});
export default mongoose.model('QuizAttempt',schema);
