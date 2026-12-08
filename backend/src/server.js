const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const authMiddleware = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const subjectRoutes = require('./routes/subjects');
const scheduleRoutes = require('./routes/schedules');
const goalRoutes = require('./routes/goals');
const assignmentRoutes = require('./routes/assignments');
const examRoutes = require('./routes/exams');
const noteRoutes = require('./routes/notes');
const focusRoutes = require('./routes/focus');
const privacyRoutes = require('./routes/privacy');

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'student-study-planner-api',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      dbName: mongoose.connection.name || null,
    });
  });

  app.use('/', privacyRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', authMiddleware, dashboardRoutes);
  app.use('/api/subjects', authMiddleware, subjectRoutes);
  app.use('/api/schedules', authMiddleware, scheduleRoutes);
  app.use('/api/goals', authMiddleware, goalRoutes);
  app.use('/api/assignments', authMiddleware, assignmentRoutes);
  app.use('/api/exams', authMiddleware, examRoutes);
  app.use('/api/notes', authMiddleware, noteRoutes);
  app.use('/api/focus', authMiddleware, focusRoutes);

  app.use((req, res) => {
    res.status(404).json({ message: 'API route not found.' });
  });

  app.use(errorHandler);
  return app;
}

async function startServer() {
  const port = Number(process.env.PORT || 5000);
  const conn = await connectDB();
  console.log(`Connected to MongoDB (${conn.host}/${conn.name})`);
  const app = createApp();
  app.listen(port, () => {
    console.log(`Student Study Planner API listening on http://localhost:${port}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
