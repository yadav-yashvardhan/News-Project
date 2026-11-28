import { useEffect, useRef, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

export default function AIAnalystSidebar({ article, onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [deepDiving, setDeepDiving] = useState(false);
  const inputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const context = article.content || article.description || article.url || article.title;

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // On open: auto-trigger Deep Dive
  useEffect(() => {
    triggerDeepDive();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article]);

  async function send(question, mode = "default") {
    const text = question.trim();
    if (!text || loading) return;
    setMessages((cur) => [...cur, { role: "user", content: text }]);
    setInput("");
    setLoading(true);
    try {
      const resp = await fetch(`${API_URL}/api/chat/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: text,
          context,
          mode,
          title: article.title,
          description: article.description || "",
          url: article.url || "",
        }),
      });
      if (!resp.ok) throw new Error();
      const data = await resp.json();
      const answer =
        mode === "bias"
          ? `Bias Score: ${data.score ?? "N/A"} (${data.label ?? "Unknown"})\n${data.rationale || data.analysis || ""}`
          : data.answer || "No response received.";
      setMessages((cur) => [...cur, { role: "ai", content: answer }]);
    } catch {
      setMessages((cur) => [...cur, { role: "ai", content: "Unable to reach the AI Analyst server." }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  async function triggerDeepDive() {
    setDeepDiving(true);
    setMessages([{ role: "system", content: "🔍 Starting Deep Dive — researching this news…" }]);
    setLoading(true);
    try {
      const resp = await fetch(`${API_URL}/api/chat/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: "Deep Dive: Research this news article thoroughly. Cover: (1) What exactly happened, (2) Background and context readers need to know, (3) Key people, organisations, or technologies involved, (4) Why this matters and its potential impact, (5) Any differing perspectives or controversies. Write in a clear, engaging journalistic style.",
          context,
          mode: "deepdive",
          title: article.title,
          description: article.description || "",
          url: article.url || "",
          source: article.source?.name || "",
        }),
      });
      if (!resp.ok) throw new Error();
      const data = await resp.json();
      const answer = data.answer || "Deep Dive unavailable.";
      setMessages([{ role: "ai", content: answer, isDeepDive: true }]);
    } catch {
      setMessages([{ role: "ai", content: "Deep Dive unavailable — you can still ask questions below.", isDeepDive: false }]);
    } finally {
      setLoading(false);
      setDeepDiving(false);
      inputRef.current?.focus();
    }
  }

  function startVoiceInput() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return window.alert("Voice input is not supported by this browser.");
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
      setListening(false);
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognitionRef.current = recognition;
    setListening(true);
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(" ")
        .trim();
      if (transcript) {
        // Auto-send voice input immediately
        send(transcript, "default");
      }
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
    };
    recognition.onerror = () => {
      recognitionRef.current = null;
      setListening(false);
    };
    recognition.start();
  }

  return (
    <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-white shadow-2xl border-l border-purple-200 flex flex-col">
      {/* Header */}
      <div className="p-5 border-b border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bold text-gray-900 text-base">AI Analyst</h2>
          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2 leading-snug">{article.title}</p>
          {article.source?.name && (
            <span className="inline-block mt-1 text-[10px] text-blue-600 font-semibold bg-blue-100 px-2 py-0.5 rounded">
              {article.source.name}
            </span>
          )}
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex-shrink-0 w-9 h-9 rounded-lg bg-white text-gray-700 hover:bg-gray-100 flex items-center justify-center font-bold text-lg shadow-sm border border-gray-200"
        >
          ×
        </button>
      </div>

      {/* Quick Actions */}
      <div className="px-4 py-3 flex flex-wrap gap-2 border-b bg-gray-50">
        <button
          type="button"
          onClick={triggerDeepDive}
          disabled={loading}
          className="px-3 py-2 rounded-lg bg-purple-600 text-white text-sm font-medium disabled:opacity-60 hover:bg-purple-700 transition-colors"
        >
          {deepDiving ? "🔍 Diving…" : "🔍 Deep Dive"}
        </button>
        <button
          type="button"
          onClick={() => send("Check this article for political bias and media framing.", "bias")}
          disabled={loading}
          className="px-3 py-2 rounded-lg bg-orange-100 text-orange-800 text-sm hover:bg-orange-200 transition-colors disabled:opacity-60"
        >
          Bias Check
        </button>
        <button
          type="button"
          onClick={() => send("Explain this article like I am five years old.", "eli5")}
          disabled={loading}
          className="px-3 py-2 rounded-lg bg-green-100 text-green-800 text-sm hover:bg-green-200 transition-colors disabled:opacity-60"
        >
          Explain Simply
        </button>
        <button
          type="button"
          onClick={startVoiceInput}
          disabled={loading}
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 flex items-center gap-1.5 ${
            listening
              ? "bg-red-500 text-white animate-pulse"
              : "bg-blue-100 text-blue-800 hover:bg-blue-200"
          }`}
        >
          {listening ? "🎙️ Listening… (tap to stop)" : "🎙️ Talk with AI"}
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 && !loading && (
          <p className="text-center text-gray-400 mt-12 text-sm">Starting Deep Dive…</p>
        )}

        {messages.map((msg, i) => {
          if (msg.role === "system") {
            return (
              <p key={i} className="text-center text-purple-500 text-sm italic">{msg.content}</p>
            );
          }
          if (msg.role === "user") {
            return (
              <div key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-3 bg-purple-600 text-white text-sm leading-relaxed">
                {msg.content}
              </div>
            );
          }
          return (
            <div key={i} className={`mr-auto max-w-[90%] rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
              msg.isDeepDive
                ? "bg-gradient-to-br from-purple-50 to-blue-50 text-gray-800 border border-purple-100"
                : "bg-gray-100 text-gray-800"
            }`}>
              {msg.isDeepDive && (
                <div className="flex items-center gap-1.5 mb-2 text-purple-700 font-semibold text-xs uppercase tracking-wide">
                  🔍 Deep Dive Report
                </div>
              )}
              {msg.content}
            </div>
          );
        })}

        {loading && (
          <div className="mr-auto flex items-center gap-2 text-sm text-gray-500 bg-gray-100 rounded-2xl rounded-tl-sm px-4 py-3">
            <span className="flex gap-1">
              <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
            </span>
            {deepDiving ? "AI is researching deeply…" : "AI is thinking…"}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="p-4 border-t border-gray-200 flex gap-3 bg-white"
      >
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={listening ? "Listening to your voice…" : "Ask anything about this news…"}
          className="flex-1 px-4 py-3 border border-gray-300 rounded-xl text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
          disabled={listening}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-medium text-sm disabled:opacity-60 transition-colors"
        >
          Send
        </button>
      </form>
    </aside>
  );
}
