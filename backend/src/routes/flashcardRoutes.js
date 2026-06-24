const express = require('express');
const router = express.Router();
const Document = require('../models/Document');
const Flashcard = require('../models/Flashcard');
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');
const { generateFlashcardsFromDoc } = require('../utils/gemini');

// @desc    Generate flashcards from a document
// @route   POST /api/flashcards/generate
// @access  Private
router.post('/generate', protect, async (req, res) => {
  const { documentId } = req.body;

  if (!documentId) {
    return res.status(400).json({ message: 'Document ID is required' });
  }

  try {
    const doc = await Document.findOne({ _id: documentId, user: req.user.id });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Check if flashcards already exist for this document to avoid duplicate API cost
    const existingCards = await Flashcard.find({ document: documentId, user: req.user.id });
    if (existingCards && existingCards.length > 0) {
      return res.json({ flashcards: existingCards, generated: false });
    }

    if (!doc.extractedText || doc.extractedText.trim() === '') {
      return res.status(400).json({ message: 'No content in document to generate flashcards.' });
    }

    // Generate flashcards from Gemini
    const cardsData = await generateFlashcardsFromDoc(doc.extractedText, req.headers['x-groq-api-key']);

    // Save cards to DB
    const flashcardsToCreate = cardsData.map(card => ({
      user: req.user.id,
      document: documentId,
      question: card.question,
      answer: card.answer,
      subject: doc.subject
    }));

    const createdCards = await Flashcard.insertMany(flashcardsToCreate);

    // Log Activity
    await Activity.create({
      user: req.user.id,
      type: 'flashcard_generate',
      description: `Generated ${createdCards.length} flashcards for "${doc.originalname}"`,
      subject: doc.subject
    });

    res.status(201).json({ flashcards: createdCards, generated: true });
  } catch (error) {
    console.error('Flashcard generation route error:', error.message);
    res.status(500).json({ message: error.message || 'Error generating flashcards' });
  }
});

// @desc    Get all flashcards (with filters)
// @route   GET /api/flashcards
// @access  Private
router.get('/', protect, async (req, res) => {
  const { documentId, favorite, subject } = req.query;

  try {
    const query = { user: req.user.id };

    if (documentId) {
      query.document = documentId;
    }
    
    if (favorite === 'true') {
      query.isFavorite = true;
    }

    if (subject && subject !== 'All') {
      query.subject = subject;
    }

    const cards = await Flashcard.find(query).populate('document', 'originalname').sort({ createdAt: -1 });
    res.json(cards);
  } catch (error) {
    console.error('Fetch flashcards error:', error.message);
    res.status(500).json({ message: 'Server error fetching flashcards' });
  }
});

// @desc    Toggle favorite status of a flashcard
// @route   PUT /api/flashcards/:id/favorite
// @access  Private
router.put('/:id/favorite', protect, async (req, res) => {
  try {
    const card = await Flashcard.findOne({ _id: req.params.id, user: req.user.id });
    if (!card) {
      return res.status(404).json({ message: 'Flashcard not found' });
    }

    card.isFavorite = !card.isFavorite;
    await card.save();

    if (card.isFavorite) {
      // Log activity when a card is favorited
      await Activity.create({
        user: req.user.id,
        type: 'favorite_add',
        description: `Favorited a flashcard from subject: ${card.subject}`,
        subject: card.subject
      });
    }

    res.json(card);
  } catch (error) {
    console.error('Toggle favorite error:', error.message);
    res.status(500).json({ message: 'Server error toggling favorite status' });
  }
});

// @desc    Delete a flashcard
// @route   DELETE /api/flashcards/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const card = await Flashcard.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!card) {
      return res.status(404).json({ message: 'Flashcard not found' });
    }
    res.json({ message: 'Flashcard deleted successfully' });
  } catch (error) {
    console.error('Delete flashcard error:', error.message);
    res.status(500).json({ message: 'Server error deleting flashcard' });
  }
});

module.exports = router;
