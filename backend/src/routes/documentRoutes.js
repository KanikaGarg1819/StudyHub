const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pdfParse = require('pdf-parse');
const Document = require('../models/Document');
const Flashcard = require('../models/Flashcard');
const QuizResult = require('../models/QuizResult');
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Save with unique name to prevent collisions
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB limit
});

// @desc    Upload a study document (PDF)
// @route   POST /api/documents/upload
// @access  Private
router.post('/upload', protect, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded or file type is invalid' });
    }

    const { subject } = req.body;
    const finalSubject = subject && subject.trim() !== '' ? subject.trim() : 'General';

    // Read the PDF and parse text
    const dataBuffer = fs.readFileSync(req.file.path);
    let parsedText = '';
    
    try {
      const pdfData = await pdfParse(dataBuffer);
      parsedText = pdfData.text;
    } catch (parseError) {
      console.error('PDF parsing error:', parseError.message);
      // Clean up file if parsing fails completely
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Failed to read PDF text. The file might be corrupt or scanned.' });
    }

    // Save to Database
    const doc = await Document.create({
      user: req.user.id,
      filename: req.file.filename,
      originalname: req.file.originalname,
      filepath: `/uploads/${req.file.filename}`,
      size: req.file.size,
      subject: finalSubject,
      extractedText: parsedText
    });

    // Create activity log
    await Activity.create({
      user: req.user.id,
      type: 'upload',
      description: `Uploaded document: "${req.file.originalname}"`,
      subject: finalSubject
    });

    res.status(201).json({
      _id: doc._id,
      originalname: doc.originalname,
      filename: doc.filename,
      filepath: doc.filepath,
      size: doc.size,
      subject: doc.subject,
      createdAt: doc.createdAt
    });
  } catch (error) {
    console.error('Upload route error:', error.message);
    // Cleanup physical file if error occurs
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: error.message || 'Server error during upload' });
  }
});

// @desc    Get all documents for current user
// @route   GET /api/documents
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { subject } = req.query;
    const query = { user: req.user.id };

    if (subject && subject !== 'All') {
      query.subject = subject;
    }

    // Exclude heavy extractedText for listing to keep payload small
    const docs = await Document.find(query)
      .select('-extractedText')
      .sort({ createdAt: -1 });

    res.json(docs);
  } catch (error) {
    console.error('Fetch documents error:', error.message);
    res.status(500).json({ message: 'Server error fetching documents' });
  }
});

// @desc    Get a single document with text
// @route   GET /api/documents/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const doc = await Document.findOne({ _id: req.params.id, user: req.user.id });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }
    res.json(doc);
  } catch (error) {
    console.error('Fetch document error:', error.message);
    res.status(500).json({ message: 'Server error fetching document' });
  }
});

// @desc    Update document subject
// @route   PUT /api/documents/:id/subject
// @access  Private
router.put('/:id/subject', protect, async (req, res) => {
  try {
    const { subject } = req.body;
    if (!subject || subject.trim() === '') {
      return res.status(400).json({ message: 'Subject is required' });
    }

    const doc = await Document.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { subject: subject.trim() },
      { new: true }
    ).select('-extractedText');

    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Update associated flashcards & quiz results subjects
    await Flashcard.updateMany({ document: doc._id, user: req.user.id }, { subject: doc.subject });
    await QuizResult.updateMany({ document: doc._id, user: req.user.id }, { subject: doc.subject });

    res.json(doc);
  } catch (error) {
    console.error('Update subject error:', error.message);
    res.status(500).json({ message: 'Server error updating subject' });
  }
});

// @desc    Delete a document
// @route   DELETE /api/documents/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const doc = await Document.findOne({ _id: req.params.id, user: req.user.id });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Delete the file from the filesystem
    const physicalPath = path.join(__dirname, '../../uploads', doc.filename);
    if (fs.existsSync(physicalPath)) {
      fs.unlinkSync(physicalPath);
    }

    // Delete the document from DB
    await Document.deleteOne({ _id: doc._id });

    // Clean up associated flashcards and quizzes
    await Flashcard.deleteMany({ document: doc._id, user: req.user.id });
    await QuizResult.deleteMany({ document: doc._id, user: req.user.id });

    // Create activity log
    await Activity.create({
      user: req.user.id,
      type: 'upload', // categorised under uploads
      description: `Deleted document: "${doc.originalname}"`,
      subject: doc.subject
    });

    res.json({ message: 'Document and all associated study materials deleted' });
  } catch (error) {
    console.error('Delete document error:', error.message);
    res.status(500).json({ message: 'Server error deleting document' });
  }
});

module.exports = router;
