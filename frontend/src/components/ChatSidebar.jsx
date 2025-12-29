import { useState } from "react";
import "../styles/sidebar.css";

export default function ChatSidebar({
  chats = [],
  activeChatId = null,
  onSelectChat,
  onNewChat,
  onRenameChat,
  onDeleteChat,
}) {
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");

  /* 🚫 Prevent selecting while renaming */
  const handleSelectChat = (chatId) => {
    if (editingId) return;
    onSelectChat(chatId);
  };

  /* ✏️ Start rename */
  const startEdit = (chat, e) => {
    e.stopPropagation();
    setEditingId(chat._id);
    setTitle(chat.title || "");
  };

  /* 💾 Save rename */
  const saveEdit = async (chatId) => {
    if (title.trim()) {
      await onRenameChat(chatId, title.trim());
    }
    setEditingId(null);
    setTitle("");
  };

  /* ❌ Cancel rename */
  const cancelEdit = () => {
    setEditingId(null);
    setTitle("");
  };

  /* 🗑️ Delete chat */
  const handleDelete = (chatId, e) => {
    e.stopPropagation();
    onDeleteChat(chatId);
  };

  /* ➕ New chat */
  const handleNewChat = (e) => {
    e.stopPropagation();
    onNewChat();
  };

  return (
    <aside className="sidebar">
      {/* HEADER */}
      <div className="sidebar-header">
        <h3>AIBOT</h3>

        <button
          type="button"
          className="new-chat-btn"
          onClick={handleNewChat}
          title="New chat"
        >
          ＋
        </button>
      </div>

      {/* CHAT LIST */}
      <div className="chat-list">
        {chats.length === 0 && (
          <div className="empty-chat">No conversations yet</div>
        )}

        {chats.map((chat) => {
          const active = chat._id === activeChatId;

          return (
            <div
              key={chat._id}
              className={`chat-item ${active ? "active" : ""}`}
              onClick={() => handleSelectChat(chat._id)}
            >
              {editingId === chat._id ? (
                <input
                  className="rename-input"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  onBlur={() => saveEdit(chat._id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveEdit(chat._id);
                    if (e.key === "Escape") cancelEdit();
                  }}
                />
              ) : (
                <>
                  <div className="chat-row">
                    <div className="chat-title">
                      {chat.title || "New conversation"}
                    </div>

                    <div
                      className="chat-actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        title="Rename"
                        onClick={(e) => startEdit(chat, e)}
                      >
                        ✏️
                      </button>

                      <button
                        type="button"
                        title="Delete"
                        onClick={(e) => handleDelete(chat._id, e)}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  {chat.updated_at && (
                    <div className="chat-time">
                      {new Date(chat.updated_at).toLocaleDateString()}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}