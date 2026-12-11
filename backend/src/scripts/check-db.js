import 'dotenv/config';
import mongoose from 'mongoose';
import { mongoOptions, databaseFailure } from '../config/db.js';
try {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
  console.log('Checking MongoDB connectivity (read-only ping; no seeding or index creation)…');
  await mongoose.connect(process.env.MONGODB_URI, {...mongoOptions(), autoIndex:false, autoCreate:false});
  await mongoose.connection.db.admin().command({ping:1});
  console.log('MongoDB connection and ping succeeded.');
} catch (err) {
  console.error(databaseFailure(err));
  process.exitCode=1;
} finally { await mongoose.disconnect(); }
