const express = require("express");
const router = express.Router();

const ChatSession = require("../models/ChatSession");
const ChatMessage = require("../models/ChatMessage");
const Document = require("../models/Document");
const askAI = require("../services/ai.service");

/* 🆕 Create new chat */
router.post("/new", async (req, res) => {
  const { user_id } = req.query;

  if (!user_id) {
    return res.status(400).json({ error: "user_id required" });
  }

  try {
    const chat = await ChatSession.create({
      user_id,
      title: "New Chat",
    });

    return res.json(chat);
  } catch (err) {
    console.error("Create chat error:", err);
    return res.status(500).json({ error: "Failed to create chat" });
  }
});

/* 📜 Sidebar chats */
router.get("/sessions", async (req, res) => {
  const { user_id } = req.query;

  if (!user_id) {
    return res.status(400).json({ error: "user_id required" });
  }

  try {
    const chats = await ChatSession.find({ user_id }).sort({
      updated_at: -1,
    });

    return res.json(chats);
  } catch {
    return res.status(500).json({ error: "Failed to load chats" });
  }
});

/* 📩 Load messages */
router.get("/:chatId/messages", async (req, res) => {
  try {
    const messages = await ChatMessage.find({
      chat_id: req.params.chatId,
    }).sort({ created_at: 1 });

    return res.json(messages);
  } catch {
    return res.status(500).json({ error: "Failed to load messages" });
  }
});

/* 📤 Send message → AI (WITH DOCUMENT MEMORY ✅) */
router.post("/:chatId/message", async (req, res) => {
  const { message } = req.query;

  if (!message || !message.trim()) {
    return res.status(400).json({ error: "Message is required" });
  }

  try {
    // 1️⃣ Save user message
    await ChatMessage.create({
      chat_id: req.params.chatId,
      role: "user",
      content: message,
    });

    // 2️⃣ Load document memory (if any)
    const documents = await Document.find({
      chat_id: req.params.chatId,
    });

    let documentText = null;

    if (documents.length > 0) {
      documentText = documents
        .map((d) => d.text)
        .join("\n\n")
        .slice(0, 12000); // safety limit
    }

    // 3️⃣ Ask AI (CLEAN + GPT-STYLE)
    const aiReply = await askAI(message, documentText);

    // 4️⃣ Save bot reply
    const botMsg = await ChatMessage.create({
      chat_id: req.params.chatId,
      role: "bot",
      content: aiReply,
    });

    // 5️⃣ Auto rename chat on first message
    const chat = await ChatSession.findById(req.params.chatId);

    if (chat && chat.title === "New Chat") {
      await ChatSession.findByIdAndUpdate(req.params.chatId, {
        title: message.slice(0, 40),
        updated_at: new Date(),
      });
    } else {
      await ChatSession.findByIdAndUpdate(req.params.chatId, {
        updated_at: new Date(),
      });
    }

    return res.json(botMsg);
  } catch (err) {
    console.error("❌ Message error:", err);
    return res.status(500).json({ error: "Failed to process message" });
  }
});

/* ✏️ Rename chat */
router.put("/:chatId/rename", async (req, res) => {
  const { title } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: "Title required" });
  }

  try {
    const chat = await ChatSession.findByIdAndUpdate(
      req.params.chatId,
      {
        title: title.trim(),
        updated_at: new Date(),
      },
      { new: true }
    );

    return res.json(chat);
  } catch {
    return res.status(500).json({ error: "Rename failed" });
  }
});

/* 🗑️ Delete chat */
router.delete("/:chatId", async (req, res) => {
  try {
    await ChatMessage.deleteMany({ chat_id: req.params.chatId });
    await Document.deleteMany({ chat_id: req.params.chatId });
    await ChatSession.findByIdAndDelete(req.params.chatId);

    return res.json({ success: true });
  } catch {
    return res.status(500).json({ error: "Delete failed" });
  }
});

module.exports = router;