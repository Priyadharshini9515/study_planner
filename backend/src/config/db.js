const mongoose = require('mongoose');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectDB(uri) {
  const mongoUri =
    uri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/student_study_planner';
  mongoose.set('strictQuery', true);

  const maxAttempts = process.env.NODE_ENV === 'test' ? 1 : 3;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 20000,
        connectTimeoutMS: 20000,
        socketTimeoutMS: 45000,
        family: 4,
      });
      return mongoose.connection;
    } catch (err) {
      lastError = err;
      await mongoose.disconnect().catch(() => {});
      if (attempt < maxAttempts) {
        console.warn(`MongoDB connection attempt ${attempt}/${maxAttempts} failed. Retrying...`);
        await sleep(2000);
      }
    }
  }

  throw lastError;
}

module.exports = { connectDB };
