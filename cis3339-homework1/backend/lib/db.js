const mongoose = require('mongoose');
const Student = require('../models/Student');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

const RETRY_DELAY_MS = 5000;

// Fail fast instead of silently queueing queries while the database is down.
mongoose.set('bufferCommands', false);
mongoose.set('strictQuery', true);

const isConnected = () => mongoose.connection.readyState === 1;

/**
 * Creates the collections and indexes (including the unique indexes that enforce
 * no-duplicate students, courses and enrollments). Safe to run on every startup:
 * MongoDB creates the database the first time something is written to it.
 */
async function initializeDatabase() {
  for (const model of [Student, Course, Enrollment]) {
    await model.createCollection().catch((err) => {
      if (err.codeName !== 'NamespaceExists') throw err;
    });
    await model.syncIndexes();
  }
}

/** Connects to MongoDB, retrying until it succeeds so the server survives MongoDB starting late. */
async function connectWithRetry(uri) {
  for (;;) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      await initializeDatabase();
      const { host, port, name } = mongoose.connection;
      console.log(`Connected to MongoDB at ${host}:${port}/${name} (collections and indexes ready)`);
      return;
    } catch (err) {
      console.error(`MongoDB connection failed: ${err.message}`);
      console.error(`Is MongoDB Community Edition running? Retrying in ${RETRY_DELAY_MS / 1000}s...`);
      await mongoose.disconnect().catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}

let everConnected = false;
mongoose.connection.on('connected', () => {
  everConnected = true;
});
mongoose.connection.on('disconnected', () => {
  if (everConnected) console.warn('MongoDB disconnected');
});
mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'));

module.exports = { connectWithRetry, isConnected, mongoose };
