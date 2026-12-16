import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

import authRoutes from './src/routes/authRoutes.js';
import comparisonRoutes from './src/routes/comparisonRoutes.js';
import { notFound, errorHandler } from './src/middleware/errorMiddleware.js';

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// Render and similar hosts sit behind a proxy; needed for correct IPs in rate limits.
if (isProduction) app.set('trust proxy', 1);

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  }),
);
app.use(morgan(isProduction ? 'combined' : 'dev'));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/comparisons', comparisonRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
