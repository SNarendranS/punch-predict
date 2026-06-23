import express from 'express';
import cors from 'cors';
import { connectDatabase } from './config/database';
import { config } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import authRoutes from './routes/authRoutes';
import dailyLogRoutes from './routes/dailyLogRoutes';
import preferenceRoutes from './routes/preferenceRoutes';
import breakTemplateRoutes from './routes/breakTemplateRoutes';
import predictionRoutes from './routes/predictionRoutes';

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/dailylogs', dailyLogRoutes);
app.use('/api/preferences', preferenceRoutes);
app.use('/api/breaktemplates', breakTemplateRoutes);
app.use('/api/predictions', predictionRoutes);

// Error handler
app.use(errorHandler);

async function start() {
  await connectDatabase();
  app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });
}

start().catch(console.error);

export default app;