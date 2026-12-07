import { createServer } from 'http';
import app from './app.js';
import { connectDB } from './config/db.js';
import { initSocket } from './sockets/index.js';
import dotenv from 'dotenv';

dotenv.config();

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('Configure MONGODB_URI and a JWT_SECRET of at least 32 characters');
const PORT = process.env.PORT || 5001;
const httpServer = createServer(app);

initSocket(httpServer);

connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log('Server running on port ' + PORT);
  });
}).catch((err) => {
  console.error('DB connection failed:', err);
  process.exit(1);
});
