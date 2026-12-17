import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { clerkMiddleware } from '@clerk/express';

import authRoutes from './src/routes/authRoutes.js';
import comparisonRoutes from './src/routes/comparisonRoutes.js';
import { clerkWebhook } from './src/controllers/webhookController.js';
import { notFound, errorHandler } from './src/middleware/errorMiddleware.js';

const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

// Render and similar hosts sit behind a proxy; needed for correct IPs in rate limits.
if (isProduction) app.set('trust proxy', 1);

app.use(
  cors({
    origin: clientUrl,
    // The frontend sends the Clerk session token in the Authorization header.
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
app.use(morgan(isProduction ? 'combined' : 'dev'));

// Clerk webhooks need the raw body to check the signature, so this route comes
// before express.json().
app.post('/api/webhooks/clerk', express.raw({ type: 'application/json', limit: '1mb' }), clerkWebhook);

app.use(express.json({ limit: '100kb' }));
// Reads the Clerk session token on every request; protect() then requires it.
// authorizedParties makes sure the token was issued for our own frontend.
app.use(clerkMiddleware({ authorizedParties: [clientUrl] }));

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/comparisons', comparisonRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
