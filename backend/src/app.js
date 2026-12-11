import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

import aiRoutes from './routes/ai.routes.js';
import paymentRoutes, {paymentWebhook} from './routes/payment.routes.js';
import mongoose from 'mongoose';
import communityRoutes from './routes/community.routes.js';
import rewardsRoutes from './routes/rewards.routes.js';
import learningDashboardRoutes from './routes/learningDashboard.routes.js';
import assessmentRoutes from './routes/assessment.routes.js';
import certificateRoutes from './routes/certificate.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import discoveryRoutes from './routes/discovery.routes.js';
import authRoutes from './routes/auth.routes.js';
import courseRoutes from './routes/course.routes.js';
import lessonRoutes from './routes/lesson.routes.js';
import enrollmentRoutes from './routes/enrollment.routes.js';
import reviewRoutes from './routes/review.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import userRoutes from './routes/user.routes.js';
import adminRoutes from './routes/admin.routes.js';
import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();

app.disable('x-powered-by');
if(process.env.TRUST_PROXY === '1') app.set('trust proxy',1);
app.use(helmet());


const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
app.use('/api', limiter);

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

app.post('/api/v1/payments/webhook',express.raw({type:'application/json',limit:'256kb'}),paymentWebhook);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(mongoSanitize());
app.use(hpp());
app.use(compression());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.get('/api/ready', (req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({status:mongoose.connection.readyState===1?'ready':'unavailable'}));
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/community', communityRoutes);
app.use('/api/v1/rewards', rewardsRoutes);
app.use('/api/v1/assessments', assessmentRoutes);
app.use('/api/v1/learning-dashboard',learningDashboardRoutes);
app.use('/api/v1/certificates', certificateRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/discovery', discoveryRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/courses', courseRoutes);
app.use('/api/v1/lessons', lessonRoutes);
app.use('/api/v1/enrollments', enrollmentRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use('/api', (req,res)=>res.status(404).json({success:false,message:'API route not found'}));
app.use(errorHandler);

const allowedOrigins = [
  ...(process.env.CLIENT_URL || '')
    .split(',')
    .map(url => url.trim().replace(/\/$/, ''))
    .filter(Boolean),

  ...(process.env.NODE_ENV !== 'production'
    ? ['http://localhost:5173', 'http://localhost:3000']
    : [])
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests without an Origin header
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin.replace(/\/$/, ''))) {
      return callback(null, true);
    }

    return callback(new Error('CORS: Origin not allowed'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

export default app;