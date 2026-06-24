require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { connectDB } = require('./utils/db');

// Import routes
const authRoutes = require('./routes/authRoutes');
const documentRoutes = require('./routes/documentRoutes');
const aiRoutes = require('./routes/aiRoutes');
const flashcardRoutes = require('./routes/flashcardRoutes');
const quizRoutes = require('./routes/quizRoutes');
const statsRoutes = require('./routes/statsRoutes');

const app = express();

// Middleware
app.use(cors({
  origin: '*', // Allow all origins for dev/testing ease
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Groq-API-Key']
}));
app.use(express.json());

// Serve static uploads folder (embedded PDF viewer needs this)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Connect to Database (falls back to mongodb-memory-server if MONGODB_URI is not in env)
connectDB();

// Bind API Routes
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/stats', statsRoutes);

// Base route for status check
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    message: 'AI Learning Assistant API is running',
    memory_db: !process.env.MONGODB_URI,
    ai_enabled: !!process.env.GROQ_API_KEY
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error stack:', err.stack);
  res.status(500).json({
    message: err.message || 'An internal server error occurred',
    error: process.env.NODE_ENV === 'development' ? err.stack : {}
  });
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  if (!process.env.GROQ_API_KEY) {
    console.log('\x1b[33m%s\x1b[0m', '⚠️  WARNING: GROQ_API_KEY is not configured in your .env file! AI features will fail until a key is supplied.');
  } else {
    console.log('✨ Groq AI connection ready.');
  }
});
