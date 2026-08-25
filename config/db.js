const mongoose = require('mongoose');

/**
 * Connect to MongoDB using DB_URI from environment.
 * Retries a few times so containerized Mongo can come up first.
 */
async function connectDB() {
  const uri = process.env.DB_URI;
  if (!uri) throw new Error('DB_URI is not defined in .env');

  const maxAttempts = 5;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
      });
      // eslint-disable-next-line no-console
      console.log(`[db] MongoDB connected (${attempt})`);
      return;
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(`[db] connection attempt ${attempt} failed: ${err.message}`);
      if (attempt === maxAttempts) throw err;
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

module.exports = connectDB;
