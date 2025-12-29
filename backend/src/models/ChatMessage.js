const mongoose = require("mongoose");

const ChatMessageSchema = new mongoose.Schema(
  {
    // 🔗 Which chat this message belongs to
    chat_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ChatSession",
      required: true,
      index: true,
    },

    // 👤 user | 🤖 bot
    role: {
      type: String,
      enum: ["user", "bot"],
      required: true,
    },

    // 💬 actual message text
    content: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: false, // ❌ no need for message updates
    },
  }
);

/* ✅ Clean JSON output for frontend */
ChatMessageSchema.set("toJSON", {
  virtuals: true,
  transform: (_, ret) => {
    ret._id = ret._id.toString();
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("ChatMessage", ChatMessageSchema);