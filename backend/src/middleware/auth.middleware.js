import jwt from 'jsonwebtoken';
import User from '../models/User.model.js';
import { AppError } from './errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) throw new AppError('Not authenticated', 401);

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id).select('-password');
  if (!user || (decoded.version||0)!==(user.tokenVersion||0)) throw new AppError('User not found', 401);
  if (user.isBanned || !user.isActive) throw new AppError('Account banned', 403);

  res.set('Cache-Control','no-store');
  req.user = user;
  next();
});

export const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError('You do not have permission', 403));
  }
  next();
};

export const optionalAuth = asyncHandler(async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if(user?.isActive&&!user.isBanned&&(decoded.version||0)===(user.tokenVersion||0)){req.user=user;res.set('Cache-Control','no-store');}
    } catch {}
  }
  next();
});