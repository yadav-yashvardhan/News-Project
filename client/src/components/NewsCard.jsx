import { useRef, useState } from "react";
import SmartText from "./SmartText";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const definitionCache = new Map();

export default function NewsCard({ title, description, urlToImage, source, publishedAt, difficultWords, onOpen }) {
  const [imageFailed, setImageFailed] = useState(false);
  const [tooltip, setTooltip] = useState(null);
  const cardRef = useRef(null);
  const abortRef = useRef(null);

  const date = publishedAt ? new Date(publishedAt).toLocaleDateString("en-US", { day: "numeric", month: "short" }) : "";
  const articleContext = [title, description].filter(Boolean).join(". ");

  function computeBoxPosition(targetEl) {
    const cardEl = cardRef.current;
    if (!cardEl || !targetEl) return { left: 12, top: 12 };
    const cardRect = cardEl.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const boxWidth = 224;
    const rawLeft = targetRect.left - cardRect.left;
    const left = Math.max(12, Math.min(rawLeft, Math.max(12, cardRect.width - boxWidth - 12)));
    const belowTop = targetRect.bottom - cardRect.top + 6;
    const aboveTop = Math.max(12, targetRect.top - cardRect.top - 74);
    const top = belowTop + 72 > cardRect.height ? aboveTop : belowTop;
    return { left, top };
  }

  async function handleWordDoubleClick(word, knownDef, targetEl) {
    if (abortRef.current) abortRef.current.abort();

    const pos = computeBoxPosition(targetEl);
    const cacheKey = `${word.toLowerCase()}::${articleContext.slice(0, 80)}`;

    // Known difficult word — show immediately
    if (knownDef) {
      setTooltip({ word, definition: knownDef, pos, loading: false });
      return;
    }

    // Cached result
    if (definitionCache.has(cacheKey)) {
      setTooltip({ word, definition: definitionCache.get(cacheKey), pos, loading: false });
      return;
    }

    // Show loading state, then fetch from Gemini
    setTooltip({ word, definition: "Gemini is finding meaning…", pos, loading: true });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const resp = await fetch(`${API_URL}/api/chat/define`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word, context: articleContext }),
        signal: controller.signal,
      });
      const data = await resp.json();
      const meaning = data?.definition || "Meaning unavailable.";
      definitionCache.set(cacheKey, meaning);
      setTooltip({ word, definition: meaning, pos, loading: false });
    } catch (err) {
      if (err.name !== "AbortError") {
        setTooltip({ word, definition: "Meaning unavailable.", pos, loading: false });
      }
    }
  }

  function handleDismissTooltip() {
    if (abortRef.current) abortRef.current.abort();
    setTooltip(null);
  }

  return (
    <article
      ref={cardRef}
      className="relative bg-gray-900 rounded-xl shadow-lg border border-gray-800 flex flex-col h-full hover:border-blue-500/50 transition-colors"
    >
      <div className="h-48 bg-gray-800 overflow-hidden rounded-t-xl">
        {urlToImage && !imageFailed ? (
          <img src={urlToImage} alt="" className="w-full h-full object-cover" onError={() => setImageFailed(true)} />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">📰</div>
        )}
      </div>

      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center justify-between mb-3 gap-3">
          <span className="text-xs font-bold text-blue-400 bg-blue-950/50 px-2 py-1 rounded border border-blue-900/50">{source}</span>
          <span className="text-xs text-gray-500">{date}</span>
        </div>

        <h2 className="text-lg font-bold text-white mb-3 leading-snug select-none">
          <SmartText
            text={title}
            difficultWords={difficultWords}
            highlightDifficult={false}
            onWordDoubleClick={handleWordDoubleClick}
          />
        </h2>

        <p className="text-sm text-gray-400 leading-relaxed mb-4 flex-1 select-none">
          {description ? (
            <SmartText
              text={description}
              difficultWords={difficultWords}
              onWordDoubleClick={handleWordDoubleClick}
            />
          ) : (
            "Preview unavailable."
          )}
        </p>

        <div className="mt-auto flex items-center gap-2">
          <span className="text-xs text-gray-600 italic">Double-click any word for its AI meaning</span>
        </div>

        <button
          type="button"
          onClick={onOpen}
          className="mt-3 w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors text-sm"
        >
          Read with AI
        </button>
      </div>

      {/* Word meaning tooltip */}
      {tooltip && (
        <div
          role="tooltip"
          style={{ left: `${tooltip.pos.left}px`, top: `${tooltip.pos.top}px` }}
          className="absolute z-30 w-56 rounded-lg bg-white text-black px-3 py-2.5 shadow-xl border border-gray-200 text-xs leading-snug"
        >
          <div className="flex items-start justify-between gap-2 mb-1">
            <span className="font-bold text-black">{tooltip.word}</span>
            <button
              type="button"
              onClick={handleDismissTooltip}
              className="text-gray-400 hover:text-gray-700 leading-none text-base font-bold flex-shrink-0"
              aria-label="Close"
            >
              ×
            </button>
          </div>
          {tooltip.loading ? (
            <span className="text-purple-600 italic">Gemini is finding meaning…</span>
          ) : (
            <span className="text-black">{tooltip.definition}</span>
          )}
          <div className="mt-1.5 text-gray-400 text-[10px]">powered by Gemini AI</div>
        </div>
      )}
    </article>
  );
}
