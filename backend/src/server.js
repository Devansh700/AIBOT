require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const chatRoutes = require("./routes/chat.routes");
const documentRoutes = require("./routes/document.routes");

const app = express();

/* 🔌 Connect MongoDB */
connectDB();

/* 🌍 Middleware */
app.use(
  cors({
    origin: "*", // later restrict to frontend URL
    methods: ["GET", "POST", "PUT", "DELETE"],
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

/* ✅ Health check */
app.get("/", (req, res) => {
  res.json({
    status: "AIBOT backend running 🚀",
    time: new Date().toISOString(),
  });
});

/* 💬 Chat APIs */
app.use("/chat", chatRoutes);

/* 📄 Document upload APIs */
app.use("/chat", documentRoutes); // /chat/:chatId/upload

/* ❌ Global error handler */
app.use((err, req, res, next) => {
  console.error("🔥 Server Error:", err);
  res.status(500).json({ error: "Internal Server Error" });
});

/* 🚀 Start server */
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://127.0.0.1:${PORT}`);
});