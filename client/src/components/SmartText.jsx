import { useMemo } from "react";

const WORD_SPLIT_REGEX = /([A-Za-z0-9]+(?:[''-][A-Za-z0-9]+)*)/g;
const WORD_TEST_REGEX = /^[A-Za-z0-9]+(?:[''-][A-Za-z0-9]+)*$/;

export default function SmartText({
  text,
  difficultWords = [],
  highlightDifficult = true,
  onWordDoubleClick,
}) {
  const wordsMap = useMemo(() => {
    const map = new Map();
    if (!Array.isArray(difficultWords)) return map;
    for (const item of difficultWords) {
      if (item && typeof item.word === "string" && item.word.trim()) {
        map.set(item.word.trim().toLowerCase(), item.definition || "");
      }
    }
    return map;
  }, [difficultWords]);

  if (!text) return null;

  const parts = String(text).split(WORD_SPLIT_REGEX);

  return (
    <>
      {parts.map((part, index) => {
        if (!part) return null;
        if (!WORD_TEST_REGEX.test(part)) {
          return <span key={index}>{part}</span>;
        }

        const clean = part.trim();
        const knownDef = wordsMap.get(clean.toLowerCase()) || null;
        const isHighlighted = highlightDifficult && Boolean(knownDef);

        return (
          <span
            key={index}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onWordDoubleClick?.(clean, knownDef, e.currentTarget);
            }}
            className={
              isHighlighted
                ? "cursor-pointer text-purple-400 font-bold border-b-2 border-dotted border-purple-500 select-none"
                : "cursor-pointer hover:text-white transition-colors select-none"
            }
            title="Double-click for meaning"
          >
            {part}
          </span>
        );
      })}
    </>
  );
}
