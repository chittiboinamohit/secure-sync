import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import masterRouter from './routes/index.js';
import errorHandler from './middlewares/error.middleware.js';
import globalLimiter from './middlewares/rateLimiter.js';

// Initialize configuration env vars
dotenv.config();

const app = express();

// Apply security and resource-sharing headers
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

// Apply global rate limiting to all REST API endpoints
app.use('/api', globalLimiter);

// Parse body requests in JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Collaboration service is healthy' });
});

// Mount master API routes
app.use('/api', masterRouter);

// Global Error Handler catches all exceptions from controllers and routes
app.use(errorHandler);

export default app;
