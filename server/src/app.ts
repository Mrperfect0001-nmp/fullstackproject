import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';

import { config } from './config/config';
import { errorHandler } from './middleware/errorHandler';
import { publicLimiter } from './middleware/rateLimiter';
import { sanitize } from './middleware/sanitize';
import apiRoutes from './routes/index';

export const createApp = () => {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.clientUrl,
      credentials: true,
      methods: ['GET','POST','PUT','DELETE','PATCH','OPTIONS'],
      allowedHeaders: ['Content-Type','Authorization']
    })
  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(publicLimiter);
  app.use(sanitize);
  app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'combined'));

  app.use('/api', apiRoutes);

  app.use(errorHandler);

  return app;
};
