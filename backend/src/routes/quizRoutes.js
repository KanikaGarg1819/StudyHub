const express = require('express');
const router = express.Router();
const Document = require('../models/Document');
const QuizResult = require('../models/QuizResult');
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');
const { generateQuizFromDoc } = require('../utils/gemini');

// @desc    Generate a multiple choice quiz from document
// @route   POST /api/quizzes/generate
// @access  Private
router.post('/generate', protect, async (req, res) => {
  const { documentId, count } = req.body;

  if (!documentId) {
    return res.status(400).json({ message: 'Document ID is required' });
  }

  const questionCount = count ? parseInt(count, 10) : 5;

  try {
    const doc = await Document.findOne({ _id: documentId, user: req.user.id });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (!doc.extractedText || doc.extractedText.trim() === '') {
      return res.status(400).json({ message: 'No content in document to generate a quiz.' });
    }

    // Call Gemini to generate questions
    const quizQuestions = await generateQuizFromDoc(doc.extractedText, questionCount, req.headers['x-groq-api-key']);

    res.json({ questions: quizQuestions });
  } catch (error) {
    console.error('Quiz generation route error:', error.message);
    res.status(500).json({ message: error.message || 'Error generating quiz' });
  }
});

// @desc    Save a completed quiz result
// @route   POST /api/quizzes/save
// @access  Private
router.post('/save', protect, async (req, res) => {
  const { documentId, score, totalQuestions, details } = req.body;

  if (!documentId || score === undefined || !totalQuestions || !details) {
    return res.status(400).json({ message: 'Missing required quiz result data' });
  }

  try {
    const doc = await Document.findOne({ _id: documentId, user: req.user.id });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const quizResult = await QuizResult.create({
      user: req.user.id,
      document: documentId,
      score,
      totalQuestions,
      subject: doc.subject,
      details
    });

    // Log activity
    await Activity.create({
      user: req.user.id,
      type: 'quiz_completed',
      description: `Completed quiz for "${doc.originalname}": scored ${score}/${totalQuestions}`,
      subject: doc.subject
    });

    res.status(201).json(quizResult);
  } catch (error) {
    console.error('Save quiz score error:', error.message);
    res.status(500).json({ message: 'Server error saving quiz results' });
  }
});

// @desc    Get user's past quiz history
// @route   GET /api/quizzes/history
// @access  Private
router.get('/history', protect, async (req, res) => {
  const { subject, documentId } = req.query;

  try {
    const query = { user: req.user.id };

    if (documentId) {
      query.document = documentId;
    }

    if (subject && subject !== 'All') {
      query.subject = subject;
    }

    const history = await QuizResult.find(query)
      .populate('document', 'originalname')
      .sort({ createdAt: -1 });

    res.json(history);
  } catch (error) {
    console.error('Fetch quiz history error:', error.message);
    res.status(500).json({ message: 'Server error fetching quiz history' });
  }
});

module.exports = router;
