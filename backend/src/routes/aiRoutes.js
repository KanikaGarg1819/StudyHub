const express = require('express');
const router = express.Router();
const Document = require('../models/Document');
const { protect } = require('../middleware/auth');
const { askGeminiAboutDoc, generateDocSummary, explainConcept } = require('../utils/gemini');

// @desc    Ask a question about a document
// @route   POST /api/ai/chat
// @access  Private
router.post('/chat', protect, async (req, res) => {
  const { documentId, question, chatHistory } = req.body;

  if (!question || question.trim() === '') {
    return res.status(400).json({ message: 'Question is required' });
  }

  try {
    let documentText = 'No document context provided.';
    
    if (documentId) {
      const doc = await Document.findOne({ _id: documentId, user: req.user.id });
      if (!doc) {
        return res.status(404).json({ message: 'Document not found' });
      }
      documentText = doc.extractedText || 'This document is empty.';
    }

    const answer = await askGeminiAboutDoc(
      documentText, 
      question, 
      chatHistory, 
      req.headers['x-groq-api-key']
    );
    res.json({ answer });
  } catch (error) {
    console.error('AI Chat route error:', error.message);
    res.status(500).json({ message: error.message || 'Error communicating with AI model' });
  }
});

// @desc    Generate summary for a document (with caching)
// @route   POST /api/ai/summary
// @access  Private
router.post('/summary', protect, async (req, res) => {
  const { documentId } = req.body;

  if (!documentId) {
    return res.status(400).json({ message: 'Document ID is required' });
  }

  try {
    const doc = await Document.findOne({ _id: documentId, user: req.user.id });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Check if summary is already cached
    if (doc.summary && doc.summary.trim() !== '') {
      return res.json({ summary: doc.summary, cached: true });
    }

    if (!doc.extractedText || doc.extractedText.trim() === '') {
      return res.status(400).json({ message: 'No content available in document to summarize.' });
    }

    // Generate summary
    const summary = await generateDocSummary(doc.extractedText, req.headers['x-groq-api-key']);

    // Cache the summary in the document
    doc.summary = summary;
    await doc.save();

    res.json({ summary, cached: false });
  } catch (error) {
    console.error('AI Summary route error:', error.message);
    res.status(500).json({ message: error.message || 'Error generating summary' });
  }
});

// @desc    Explain a specific concept
// @route   POST /api/ai/explain
// @access  Private
router.post('/explain', protect, async (req, res) => {
  const { documentId, topic } = req.body;

  if (!topic || topic.trim() === '') {
    return res.status(400).json({ message: 'Topic is required' });
  }

  try {
    let documentText = '';
    
    if (documentId) {
      const doc = await Document.findOne({ _id: documentId, user: req.user.id });
      if (doc) {
        documentText = doc.extractedText;
      }
    }

    const explanation = await explainConcept(documentText, topic, req.headers['x-groq-api-key']);
    res.json({ explanation });
  } catch (error) {
    console.error('AI Explainer route error:', error.message);
    res.status(500).json({ message: error.message || 'Error explaining concept' });
  }
});

module.exports = router;
