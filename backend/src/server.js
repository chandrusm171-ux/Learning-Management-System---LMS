
import 'dotenv/config';

import { createServer } from 'http';
import mongoose from 'mongoose';

import app from './app.js';
import { connectDB, databaseFailure } from './config/db.js';
import { initSocket } from './sockets/index.js';

import Payment from './models/Payment.model.js';
import AIUsage from './models/AIUsage.model.js';

import { paymentMode } from './services/payment.js';

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const PORT = Number(process.env.PORT || 5001);

const httpServer = createServer(app);

let isShuttingDown = false;

// --------------------------------------------------
// ENVIRONMENT VALIDATION
// --------------------------------------------------

function validateEnvironment() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing in environment variables.');
  }

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error(
      'JWT_SECRET must be configured and contain at least 32 characters.'
    );
  }

  if (
    !Number.isInteger(PORT) ||
    PORT < 1 ||
    PORT > 65535
  ) {
    throw new Error('PORT must be a valid TCP port.');
  }

  if (process.env.CLIENT_URL) {
    const clientUrl = process.env.CLIENT_URL.trim();

    if (
      process.env.NODE_ENV === 'production' &&
      !clientUrl.startsWith('https://')
    ) {
      throw new Error(
        'CLIENT_URL must use HTTPS in production.'
      );
    }
  }
}

// --------------------------------------------------
// ERROR LOGGER
// --------------------------------------------------

function logError(message, error) {
  console.error('\n========================================');
  console.error(message);
  console.error('========================================');

  if (error) {
    console.error('Error name:', error.name || 'Unknown');
    console.error('Error message:', error.message || error);
    console.error('Error code:', error.code || 'N/A');

    if (error.stack) {
      console.error('\nFull error stack:\n', error.stack);
    }

    if (error.cause) {
      console.error('\nOriginal error:', error.cause);
    }

    if (error.code === 11000) {
      console.error(
        'A duplicate MongoDB record or unique index conflict occurred.'
      );
    }
  }

  console.error('========================================\n');
}

// --------------------------------------------------
// DATABASE INITIALIZATION
// --------------------------------------------------

async function initializeDatabase() {
  console.log('[STARTUP] Connecting to MongoDB...');

  try {
    await connectDB();

    console.log('[STARTUP] MongoDB connected successfully.');
  } catch (error) {
    console.error(
      '[DATABASE] Connection details:',
      databaseFailure(error)
    );

    throw new Error(
      'MongoDB connection failed. Check MONGODB_URI, network access and database credentials.',
      { cause: error }
    );
  }
}

// --------------------------------------------------
// MODEL INITIALIZATION
// --------------------------------------------------

async function initializeModels() {
  console.log('[STARTUP] Initializing database models...');

  try {
    await Promise.all([
      Payment.init(),
      AIUsage.init()
    ]);

    console.log('[STARTUP] Database models initialized successfully.');
  } catch (error) {
    throw new Error(
      'Payment or AIUsage model initialization failed.',
      { cause: error }
    );
  }
}

// --------------------------------------------------
// PAYMENT INITIALIZATION
// --------------------------------------------------

async function initializePayment() {
  console.log('[STARTUP] Checking payment configuration...');

  try {
    if (paymentMode()) {
      console.log('[STARTUP] Payment mode enabled.');

      const hello = await mongoose.connection.db
        .admin()
        .command({ hello: 1 });

      if (!hello.setName && hello.msg !== 'isdbgrid') {
        throw new Error(
          'Paid checkout requires MongoDB Atlas or a replica set.'
        );
      }

      console.log(
        '[STARTUP] MongoDB replica set verification successful.'
      );
    } else {
      console.log('[STARTUP] Payment mode disabled.');
    }
  } catch (error) {
    throw new Error(
      'Payment initialization failed. Check payment configuration and MongoDB replica set settings.',
      { cause: error }
    );
  }
}

// --------------------------------------------------
// SOCKET INITIALIZATION
// --------------------------------------------------

function initializeSocket() {
  console.log('[STARTUP] Initializing Socket.IO...');

  try {
    initSocket(httpServer);

    console.log('[STARTUP] Socket.IO initialized successfully.');
  } catch (error) {
    throw new Error(
      'Socket.IO initialization failed.',
      { cause: error }
    );
  }
}

// --------------------------------------------------
// START HTTP SERVER
// --------------------------------------------------

function listen() {
  return new Promise((resolve, reject) => {
    const onError = (error) => {
      httpServer.removeListener('listening', onListening);
      reject(error);
    };

    const onListening = () => {
      httpServer.removeListener('error', onError);
      resolve();
    };

    httpServer.once('error', onError);
    httpServer.once('listening', onListening);

    httpServer.listen(PORT);
  });
}

// --------------------------------------------------
// APPLICATION STARTUP
// --------------------------------------------------

async function start() {
  try {
    console.log('\n========================================');
    console.log(' LMS V6.2 BACKEND STARTING');
    console.log('========================================\n');

    // 1. Validate environment variables
    console.log('[STARTUP] Validating environment...');
    validateEnvironment();

    console.log('[STARTUP] Environment validation successful.');

    // 2. Connect MongoDB
    await initializeDatabase();

    // 3. Initialize database models
    await initializeModels();

    // 4. Initialize payment configuration
    await initializePayment();

    // 5. Initialize Socket.IO
    initializeSocket();

    // 6. Start HTTP server
    console.log('[STARTUP] Starting HTTP server...');

    await listen();

    console.log('\n========================================');
    console.log(' LMS V6.2 BACKEND STARTED SUCCESSFULLY');
    console.log('========================================');
    console.log(`Server port: ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('MongoDB: Connected');
    console.log('Socket.IO: Initialized');
    console.log('========================================\n');

  } catch (error) {
    logError('BACKEND INITIALIZATION FAILED', error);

    await shutdown('STARTUP_FAILURE');

    process.exitCode = 1;
  }
}

// --------------------------------------------------
// HTTP SERVER ERROR HANDLER
// --------------------------------------------------

httpServer.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `[SERVER] Port ${PORT} is already in use.`
    );
  } else {
    logError('HTTP SERVER ERROR', error);
  }

  if (!isShuttingDown) {
    shutdown('HTTP_SERVER_ERROR').then(() => {
      process.exitCode = 1;
    });
  }
});

// --------------------------------------------------
// GRACEFUL SHUTDOWN
// --------------------------------------------------

async function shutdown(signal = 'SHUTDOWN') {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`\n[SHUTDOWN] Received ${signal}.`);
  console.log('[SHUTDOWN] Closing server and database connections...');

  const timeout = setTimeout(() => {
    console.error('[SHUTDOWN] Timeout reached. Forcing shutdown.');
    process.exit(1);
  }, 10000);

  timeout.unref();

  try {
    if (httpServer.listening) {
      await new Promise((resolve, reject) => {
        httpServer.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    }

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }

    console.log('[SHUTDOWN] Server closed successfully.');

    clearTimeout(timeout);

  } catch (error) {
    logError('[SHUTDOWN] Cleanup failed', error);

    clearTimeout(timeout);

    process.exitCode = 1;
  }
}

// --------------------------------------------------
// PROCESS SIGNAL HANDLERS
// --------------------------------------------------

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => {
    shutdown(signal).then(() => {
      process.exitCode = 0;
    });
  });
}

// --------------------------------------------------
// START APPLICATION
// --------------------------------------------------

start();
