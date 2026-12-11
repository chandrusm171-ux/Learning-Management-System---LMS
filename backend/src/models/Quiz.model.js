import mongoose from 'mongoose';
const question=new mongoose.Schema({prompt:String,type:String,options:[String],correct:[String],points:Number,explanation:String},{_id:false});
const schema=new mongoose.Schema({course:{type:mongoose.Schema.Types.ObjectId,ref:'Course',required:true,index:true},instructor:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},title:{type:String,required:true},description:String,minutes:Number,passingScore:Number,attemptLimit:Number,shuffleQuestions:Boolean,shuffleOptions:Boolean,isPublished:{type:Boolean,default:false},questions:[question]},{timestamps:true});
export default mongoose.model('Quiz',schema);
