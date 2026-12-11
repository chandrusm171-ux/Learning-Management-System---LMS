import {getIO} from '../sockets/index.js';
import User from '../models/User.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../middleware/errorHandler.js';
import { generateAccessToken } from '../utils/generateToken.js';
import { successResponse } from '../utils/apiResponse.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (typeof name !== 'string' || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) throw new AppError('Valid name, email and password (8–72 bytes) required', 400);
  const exists = await User.findOne({ email });
  if (exists) throw new AppError('Email already registered', 400);

  const allowedRoles = ['student', 'instructor'];
  const userRole = allowedRoles.includes(role) ? role : 'student';

  const user = await User.create({ name, email, password, role: userRole });
  const token = generateAccessToken(user._id,user.tokenVersion||0);

  successResponse(res, { user: user.toPublicJSON(), token }, 'Registered successfully', 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (typeof email !== 'string' || typeof password !== 'string') throw new AppError('Invalid credentials', 401);
  const user = await User.findOne({ email }).select('+password');
  if (!user || !user.password) throw new AppError('Invalid credentials', 401);

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new AppError('Invalid credentials', 401);

  if (user.isBanned || !user.isActive) throw new AppError('Account has been banned', 403);

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const token = generateAccessToken(user._id,user.tokenVersion||0);

  successResponse(res, { user: user.toPublicJSON(), token }, 'Login successful');
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('wishlist', 'title thumbnail price rating slug');
  successResponse(res, { user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, bio, headline, website, socialLinks, avatar } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name, bio, headline, website, socialLinks, avatar },
    { new: true, runValidators: true }
  );
  successResponse(res, { user }, 'Profile updated');
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if(typeof currentPassword!=='string'||typeof newPassword!=='string'||newPassword.length<8||Buffer.byteLength(newPassword)>72) throw new AppError('Valid password of 8–72 bytes required',400);
  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) throw new AppError('Current password incorrect', 400);

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion||0)+1;
  await user.save();
  try { getIO().in(`user-${user._id}`).disconnectSockets(true); } catch { /* no socket server in tests */ }

  const token = generateAccessToken(user._id,user.tokenVersion||0);
  successResponse(res, { token }, 'Password changed');
});