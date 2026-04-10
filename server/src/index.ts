import { createApp } from './app';
import { connectDB } from './config/db';
import { config } from './config/config';

const start = async () => {
  await connectDB();

  const app = createApp();

  app.listen(config.port, () => {
    console.log(`🚀 Server listening on http://localhost:${config.port}`);
  });
};

start().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
