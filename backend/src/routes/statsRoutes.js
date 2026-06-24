const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Document = require('../models/Document');
const Flashcard = require('../models/Flashcard');
const QuizResult = require('../models/QuizResult');
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');

// @desc    Get aggregated dashboard stats & activity feed
// @route   GET /api/stats
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Basic counts
    const totalDocs = await Document.countDocuments({ user: userId });
    const totalFlashcards = await Flashcard.countDocuments({ user: userId });
    const totalQuizzes = await QuizResult.countDocuments({ user: userId });

    // 2. Average Quiz Score
    const quizzes = await QuizResult.find({ user: userId }).select('score totalQuestions');
    let avgScore = 0;
    if (quizzes.length > 0) {
      const sumPercentages = quizzes.reduce((acc, q) => {
        const pct = (q.score / q.totalQuestions) * 100;
        return acc + pct;
      }, 0);
      avgScore = Math.round(sumPercentages / quizzes.length);
    }

    // 3. Subject-wise distribution (Documents, Flashcards, Quizzes)
    const userObjectId = new mongoose.Types.ObjectId(userId);

    // Document distribution
    const docSubjects = await Document.aggregate([
      { $match: { user: userObjectId } },
      { $group: { _id: '$subject', count: { $sum: 1 } } }
    ]);

    // Flashcard distribution
    const cardSubjects = await Flashcard.aggregate([
      { $match: { user: userObjectId } },
      { $group: { _id: '$subject', count: { $sum: 1 } } }
    ]);

    // Quiz distribution
    const quizSubjects = await QuizResult.aggregate([
      { $match: { user: userObjectId } },
      { $group: { _id: '$subject', count: { $sum: 1 } } }
    ]);

    // Merge subject data into a clean structure
    const subjectsMap = {};
    
    docSubjects.forEach(s => {
      const name = s._id || 'General';
      if (!subjectsMap[name]) subjectsMap[name] = { documents: 0, flashcards: 0, quizzes: 0 };
      subjectsMap[name].documents = s.count;
    });

    cardSubjects.forEach(s => {
      const name = s._id || 'General';
      if (!subjectsMap[name]) subjectsMap[name] = { documents: 0, flashcards: 0, quizzes: 0 };
      subjectsMap[name].flashcards = s.count;
    });

    quizSubjects.forEach(s => {
      const name = s._id || 'General';
      if (!subjectsMap[name]) subjectsMap[name] = { documents: 0, flashcards: 0, quizzes: 0 };
      subjectsMap[name].quizzes = s.count;
    });

    const subjectBreakdown = Object.keys(subjectsMap).map(subName => ({
      subject: subName,
      documents: subjectsMap[subName].documents,
      flashcards: subjectsMap[subName].flashcards,
      quizzes: subjectsMap[subName].quizzes,
      totalAssets: subjectsMap[subName].documents + subjectsMap[subName].flashcards + subjectsMap[subName].quizzes
    })).sort((a, b) => b.totalAssets - a.totalAssets);

    // 4. Recent Activity Log (Latest 10)
    const activities = await Activity.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      summary: {
        totalDocuments: totalDocs,
        totalFlashcards: totalFlashcards,
        totalQuizzesTaken: totalQuizzes,
        averageQuizScore: avgScore
      },
      subjectBreakdown,
      recentActivity: activities
    });
  } catch (error) {
    console.error('Fetch stats error:', error.message);
    res.status(500).json({ message: 'Server error generating dashboard statistics' });
  }
});

module.exports = router;
