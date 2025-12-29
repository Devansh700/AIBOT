const mongoose = require("mongoose");

const ChatSessionSchema = new mongoose.Schema(
  {
    // 🔑 user identifier (same string sent from frontend)
    user_id: {
      type: String,
      required: true,
      index: true,
    },

    // 🏷️ chat title shown in sidebar (GPT-style)
    title: {
      type: String,
      default: "New Chat",
      trim: true,
      maxlength: 100,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

/* ✅ Clean JSON output for frontend */
ChatSessionSchema.set("toJSON", {
  virtuals: true,
  transform: (_, ret) => {
    ret._id = ret._id.toString();
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("ChatSession", ChatSessionSchema);