import { useEffect, useRef, useState } from "react";
import axios from "axios";
import ChatSidebar from "../components/ChatSidebar";
import "../styles/chat.css";

const API = "http://127.0.0.1:8000";
const USER_ID = "guest-user-1";

export default function Chat() {
  const endRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);

  const [input, setInput] = useState("");
  const [pendingFile, setPendingFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  /* 🎤 mic */
  const [isListening, setIsListening] = useState(false);

  /* 🔊 speech */
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const lastSpokenRef = useRef(null);

  /* 🔽 Auto scroll */
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, uploading]);

  /* 🔊 Speak last bot message */
  useEffect(() => {
    if (!speechEnabled) return;
    if (messages.length === 0) return;

    const last = messages[messages.length - 1];
    if (last.role !== "bot") return;
    if (last.content === lastSpokenRef.current) return;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(last.content);
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.lang = "en-US";

      window.speechSynthesis.speak(utterance);
      lastSpokenRef.current = last.content;
    }
  }, [messages, speechEnabled]);

  /* 🎤 Speech Recognition */
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput((prev) => (prev ? prev + " " + transcript : transcript));
    };

    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognitionRef.current = recognition;
  }, []);

  const toggleMic = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition not supported.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  /* 📜 Load chats */
  useEffect(() => {
    loadChats();
  }, []);

  const loadChats = async () => {
    const res = await axios.get(`${API}/chat/sessions`, {
      params: { user_id: USER_ID },
    });

    if (res.data.length === 0) {
      const newChat = await axios.post(
        `${API}/chat/new`,
        null,
        { params: { user_id: USER_ID } }
      );
      setChats([newChat.data]);
      setActiveChatId(newChat.data._id);
      setMessages([]);
    } else {
      setChats(res.data);
      setActiveChatId(res.data[0]._id);
    }
  };

  /* 📩 Load messages */
  useEffect(() => {
    if (!activeChatId) return;

    window.speechSynthesis.cancel();
    lastSpokenRef.current = null;

    axios
      .get(`${API}/chat/${activeChatId}/messages`)
      .then((res) => setMessages(res.data))
      .catch(() => setMessages([]));
  }, [activeChatId]);

  /* ➕ New chat */
  const createNewChat = async () => {
    const res = await axios.post(`${API}/chat/new`, null, {
      params: { user_id: USER_ID },
    });

    setChats((prev) => [res.data, ...prev]);
    setActiveChatId(res.data._id);
    setMessages([]);
    setPendingFile(null);
    setInput("");
    window.speechSynthesis.cancel();
  };

  /* ✏️ Rename */
  const renameChat = async (chatId, title) => {
    const res = await axios.put(`${API}/chat/${chatId}/rename`, { title });
    setChats((prev) =>
      prev.map((c) => (c._id === chatId ? res.data : c))
    );
  };

  /* 🗑️ Delete */
  const deleteChat = async (chatId) => {
    if (!window.confirm("Delete this chat?")) return;

    await axios.delete(`${API}/chat/${chatId}`);

    setChats((prev) => {
      const remaining = prev.filter((c) => c._id !== chatId);
      setActiveChatId(remaining[0]?._id || null);
      setMessages([]);
      return remaining;
    });
  };

  /* 📎 File */
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) setPendingFile(file);
    fileInputRef.current.value = "";
  };

  const cancelFile = () => setPendingFile(null);

  /* 📤 Send */
  const sendMessage = async (e) => {
    e.preventDefault();
    if ((!input.trim() && !pendingFile) || loading || uploading) return;

    const userText = input.trim();
    setInput("");

    if (pendingFile) {
      setMessages((p) => [...p, { role: "user", content: `📄 ${pendingFile.name}` }]);
    }
    if (userText) {
      setMessages((p) => [...p, { role: "user", content: userText }]);
    }

    try {
      if (pendingFile) {
        setUploading(true);
        const formData = new FormData();
        formData.append("file", pendingFile);
        await axios.post(`${API}/chat/${activeChatId}/upload`, formData);
        setMessages((p) => [...p, { role: "bot", content: "✅ Document uploaded." }]);
        setPendingFile(null);
        setUploading(false);
        loadChats();
      }

      if (userText) {
        setLoading(true);
        const res = await axios.post(
          `${API}/chat/${activeChatId}/message`,
          null,
          { params: { message: userText } }
        );
        setMessages((p) => [...p, res.data]);
        setLoading(false);
      }
    } catch {
      setMessages((p) => [...p, { role: "bot", content: "⚠️ Error occurred." }]);
      setLoading(false);
      setUploading(false);
    }
  };

  return (
    <div className="chat-layout">
      <ChatSidebar
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={setActiveChatId}
        onNewChat={createNewChat}
        onRenameChat={renameChat}
        onDeleteChat={deleteChat}
      />

      <div className="chat-page">
        <header className="chat-header">AIBOT™ 🤖</header>

        <div className="chat-messages">
          {messages.map((m, i) => (
            <div key={i} className={`message ${m.role}`}>
              {m.content}
            </div>
          ))}

          {(uploading || loading) && (
            <div className="message bot typing">
              {uploading ? "Uploading…" : "AIBOT is typing…"}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={sendMessage} className="chat-input">
          <button type="button" className="upload-btn" onClick={() => fileInputRef.current.click()}>
            📎
          </button>

          <button type="button" className="upload-btn" onClick={toggleMic}>
            🎤
          </button>

          <button
            type="button"
            className="upload-btn"
            title="Toggle voice"
            onClick={() => {
              window.speechSynthesis.cancel();
              setSpeechEnabled((v) => !v);
            }}
          >
            {speechEnabled ? "🔊" : "🔇"}
          </button>

          <input
            type="file"
            ref={fileInputRef}
            hidden
            accept=".pdf,.docx,.txt"
            onChange={handleFileSelect}
          />

          <div className="input-wrapper">
            {pendingFile && (
              <div className="file-preview">
                <span>📄 {pendingFile.name}</span>
                <button type="button" onClick={cancelFile}>✕</button>
              </div>
            )}
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isListening ? "Listening…" : "Message AIBOT…"}
            />
          </div>

          <button disabled={!input.trim() && !pendingFile}>Send</button>
        </form>
      </div>
    </div>
  );
}