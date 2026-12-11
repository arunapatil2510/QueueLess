import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import { createAppServer } from './app.js';

dotenv.config({
  path: fileURLToPath(new URL('../.env', import.meta.url)),
});

const PORT = process.env.PORT || 5000;
const { httpServer } = createAppServer();

async function startServer() {
  await connectDB();

  httpServer.listen(PORT, () => {
    console.log(`QueueLess backend server running on http://localhost:${PORT}`);
  });
}

startServer();
