import { mongoOptions } from './config/db.js';
import 'dotenv/config';
import mongoose from 'mongoose';
import slugify from 'slugify';
import Category from './models/Category.model.js';
import User from './models/User.model.js';
import Course from './models/Course.model.js';
import Section from './models/Section.model.js';
import Lesson from './models/Lesson.model.js';
import { readFile } from 'node:fs/promises';
const categories = JSON.parse(await readFile(new URL('./seed/categories.json',import.meta.url),'utf8'));
const courses = JSON.parse(await readFile(new URL('./seed/courses.json',import.meta.url),'utf8'));
const email = process.env.SEED_INSTRUCTOR_EMAIL?.trim().toLowerCase();
const publish = process.argv.includes('--publish');
async function run(){
 if (!process.env.MONGODB_URI || !email) throw new Error('Set MONGODB_URI and SEED_INSTRUCTOR_EMAIL in backend/.env.');
 await mongoose.connect(process.env.MONGODB_URI,mongoOptions());
 try {
 let instructor = await User.findOne({email});
 if (!instructor && process.env.SEED_INSTRUCTOR_PASSWORD) {
 const password=process.env.SEED_INSTRUCTOR_PASSWORD;
 const name=process.env.SEED_INSTRUCTOR_NAME?.trim();
 if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length<12 || Buffer.byteLength(password)>72) throw new Error('Provide your real instructor name, valid email and a password of 12–72 bytes.');
 instructor=await User.create({email,name,password,role:'instructor'});
 console.log('Created instructor account. Remove SEED_INSTRUCTOR_PASSWORD from .env now.');
 }
 if (!instructor || instructor.role!=='instructor' || instructor.isActive===false || instructor.isBanned===true) throw new Error('No active instructor matches SEED_INSTRUCTOR_EMAIL. Register as Instructor with that email, or set SEED_INSTRUCTOR_NAME and SEED_INSTRUCTOR_PASSWORD to create a new account. Existing accounts will not be promoted or reset.');
 for (const name of categories) await Category.updateOne({slug:slugify(name,{lower:true,strict:true})},{$setOnInsert:{name,color:'#0f766e'}},{upsert:true,runValidators:true});
 let seeded=0;
 for (const entry of courses) {
 const category=await Category.findOne({slug:slugify(entry.category,{lower:true,strict:true})});
 if(!category) throw new Error('Missing category: '+entry.category);
 const slug='library-'+slugify(entry.title,{lower:true,strict:true});
 const course=await Course.findOneAndUpdate({slug},{$setOnInsert:{title:entry.title,description:entry.description,objectives:entry.objectives,subtitle:entry.subtitle||'',tags:entry.tags||[],requirements:entry.requirements||[],level:entry.level||'beginner',category:category._id,instructor:instructor._id,isFree:true,price:0,status:'draft',estimatedMinutes:entry.estimatedMinutes||entry.modules.length*30}},{upsert:true,new:true,runValidators:true});
 if(String(course.instructor)!==String(instructor._id)||course.status!=='draft'){console.log('Skipped existing course',slug);continue;}
 for(const [order,module] of entry.modules.entries()){
 const section=await Section.findOneAndUpdate({course:course._id,title:module.title},{$setOnInsert:{order,description:module.objective,isPublished:true}},{upsert:true,new:true,runValidators:true});
 for(const [index,lesson] of module.lessons.entries()) await Lesson.updateOne({course:course._id,section:section._id,title:lesson.title},{$setOnInsert:{order:index,type:'article',article:lesson.content,description:lesson.exercise,isPublished:true}},{upsert:true,runValidators:true});
 await Section.updateOne({_id:section._id},{$set:{lessonCount:await Lesson.countDocuments({section:section._id})}});
 }
 const counts={totalSections:await Section.countDocuments({course:course._id}),totalLessons:await Lesson.countDocuments({course:course._id})};
 await Course.updateOne({_id:course._id,status:'draft'},{$set:{...counts,...(publish?{status:'published',isApproved:true,approvedAt:new Date()}: {})}});
 seeded++;
 }
 for(const cat of await Category.find().select('_id')) await Category.updateOne({_id:cat._id},{$set:{courseCount:await Course.countDocuments({category:cat._id,status:'published',isApproved:true})}});
 console.log(`Seed complete: ${seeded} courses ${publish?'published by operator':'prepared as drafts'}. Existing published courses unchanged.`);
 } finally {await mongoose.disconnect();}
}
try {await run();} catch(error){console.error('Seed failed:',error.message);process.exitCode=1;}
