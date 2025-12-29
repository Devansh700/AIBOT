const mongoose = require("mongoose");

const DocumentSchema = new mongoose.Schema(
  {
    // 🔗 Which chat this document belongs to
    chat_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ChatSession",
      required: true,
      index: true,
    },

    // 📄 Original file name
    filename: {
      type: String,
      required: true,
    },

    // 📎 File type (pdf, docx, txt, etc.)
    mimetype: {
      type: String,
      required: true,
    },

    // 🧠 Extracted text (used by AI)
    text: {
      type: String,
      required: true,
    },

    // 🏷️ Optional title shown in UI later
    title: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

// ✅ Clean JSON for frontend
DocumentSchema.set("toJSON", {
  transform: (_, ret) => {
    ret._id = ret._id.toString();
    ret.chat_id = ret.chat_id.toString();
    return ret;
  },
});

module.exports = mongoose.model("Document", DocumentSchema);