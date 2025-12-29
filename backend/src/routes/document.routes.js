const express = require('express');
const router = express.Router();

const multer = require('multer');
const fs = require('fs');

const extractText = require('../services/document.service');
const Document = require('../models/Document');
const ChatSession = require('../models/ChatSession');

/* ✅ SAFE MULTER SETUP */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'src/uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

/* 🔒 PRE-BIND MIDDLEWARE (CRITICAL FIX) */
const uploadSingle = upload.single('file');

/* 📄 Upload document */
router.post('/:chatId/upload', uploadSingle, async (req, res) => {
  try {
    const { chatId } = req.params;

    if (!chatId || chatId === 'null') {
      return res.status(400).json({ error: 'Invalid chatId' });
    }

    const chat = await ChatSession.findById(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const text = await extractText(req.file);
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Text extraction failed' });
    }

    const doc = await Document.create({
      chat_id: chat._id,
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      text,
      title: req.file.originalname,
    });

    if (chat.title === 'New Chat') {
      chat.title = req.file.originalname;
      chat.updated_at = new Date();
      await chat.save();
    }

    fs.unlink(req.file.path, () => {});

    return res.json({
      success: true,
      documentId: doc._id,
      filename: doc.filename,
    });
  } catch (err) {
    console.error('❌ Document upload error:', err);
    return res.status(500).json({ error: 'Document upload failed' });
  }
});

module.exports = router;