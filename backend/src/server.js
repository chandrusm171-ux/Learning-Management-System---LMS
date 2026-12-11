import 'dotenv/config';
import { createServer } from 'http';
import app from './app.js';
import { connectDB, databaseFailure } from './config/db.js';
import { initSocket } from './sockets/index.js';
import Payment from './models/Payment.model.js';
import AIUsage from './models/AIUsage.model.js';
import {paymentMode} from './services/payment.js';
import mongoose from 'mongoose';

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('Configure MONGODB_URI and a JWT_SECRET of at least 32 characters');
const PORT = Number(process.env.PORT || 5001);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error('PORT must be a valid TCP port');
const httpServer = createServer(app);

initSocket(httpServer);

async function start() {
  try { await connectDB(); } catch (err) {
    console.error('MongoDB connection failed: ' + databaseFailure(err));
    console.error('Run npm run db:check from backend to diagnose connectivity.');
    await mongoose.disconnect();
    process.exitCode = 1;
    return;
  }
  await Promise.all([Payment.init(),AIUsage.init()]);
  if(paymentMode()){const hello=await mongoose.connection.db.admin().command({hello:1});if(!hello.setName && hello.msg!=='isdbgrid') throw new Error('Paid checkout requires a replica set or Atlas');}
  if(process.env.NODE_ENV==='production' && !/^https:\/\//.test(process.env.CLIENT_URL||''))throw new Error('Configure HTTPS CLIENT_URL in production');
  httpServer.listen(PORT, () => {
    console.log('Server running on port ' + PORT);
  });
}
start().catch(async (err) => {
  console.error('Backend initialization failed:', err.name || 'Error', err.code || '');
  if (err.code === 11000) console.error('A unique index conflicts with existing records. Review legacy data before retrying.');
  await mongoose.disconnect();
  process.exitCode = 1;
});
httpServer.on('error', async (err) => {
  console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Stop the other process or change PORT and frontend proxy target.` : `HTTP server error: ${err.code || 'unknown'}`);
  await mongoose.disconnect();
  process.exit(1);
});

for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{const timeout=setTimeout(()=>process.exit(1),10000);timeout.unref();httpServer.close(async()=>{await mongoose.disconnect();process.exit(0);});});
