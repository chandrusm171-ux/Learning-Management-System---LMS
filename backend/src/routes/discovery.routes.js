import express from 'express';
import Course from '../models/Course.model.js';
import User from '../models/User.model.js';
import Category from '../models/Category.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { successResponse } from '../utils/apiResponse.js';
const router = express.Router();
router.get('/', asyncHandler(async (req,res) => {
 const filter = {status:'published',isApproved:true};
 const [students,instructors,courses,categories,popular] = await Promise.all([
 User.countDocuments({role:'student',isActive:true,isBanned:false}), User.countDocuments({role:'instructor',isActive:true,isBanned:false}), Course.countDocuments(filter), Category.find({isActive:true}).select('name slug').sort('name'), Course.find(filter).sort({enrollmentCount:-1,createdAt:-1}).limit(6).populate('instructor','name avatar')]);
 successResponse(res,{students,instructors,courses,categories,popular});
}));
export default router;
