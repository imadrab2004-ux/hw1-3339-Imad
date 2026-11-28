const path = require('path');
const fs = require('fs');

// Load backend/.env no matter which directory the server is started from.
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const express = require('express');
const cors = require('cors');
const { connectWithRetry, isConnected, mongoose } = require('./lib/db');
const { errorHandler } = require('./lib/errors');

const PORT = Number(process.env.PORT) || 3000;
const MONGODB_URI = process.env.MONGODB_URI;
const DIST_DIR = path.join(__dirname, '..', 'frontend', 'dist');
const INDEX_HTML = path.join(DIST_DIR, 'index.html');

if (!MONGODB_URI) {
  console.error('MONGODB_URI is not set. Add it to backend/.env (see README).');
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json());

// ---------- REST API ----------
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: isConnected() ? 'connected' : 'disconnected' });
});

// Every other API route needs the database.
app.use('/api', (req, res, next) => {
  if (!isConnected()) {
    return res.status(503).json({ error: 'Database is unavailable. Please make sure MongoDB is running.' });
  }
  next();
});

app.use('/api/students', require('./routes/students'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/enrollments', require('./routes/enrollments'));

app.use('/api', (req, res) => res.status(404).json({ error: `No API route for ${req.method} ${req.originalUrl}` }));

// ---------- Built Vue application ----------
app.use(express.static(DIST_DIR, { index: false }));

// History-mode fallback: any other GET that wants HTML gets index.html, so refreshing
// /courses or /enrollments works in production instead of returning 404.
app.use((req, res, next) => {
  if (req.method !== 'GET' || !req.accepts('html')) return next();
  if (!fs.existsSync(INDEX_HTML)) {
    return res
      .status(503)
      .type('text')
      .send('The Vue frontend has not been built yet. Run "npm run build" from the project root, then restart the server.');
  }
  res.sendFile(INDEX_HTML);
});

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);

// ---------- Startup / shutdown ----------
const server = app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  if (!fs.existsSync(INDEX_HTML)) console.warn('Frontend build not found — run "npm run build" first.');
});

connectWithRetry(MONGODB_URI);

async function shutdown(signal) {
  console.log(`${signal} received, shutting down...`);
  server.close();
  await mongoose.disconnect().catch(() => {});
  process.exit(0);
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
