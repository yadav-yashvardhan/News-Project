import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
dotenv.config();

function safeParseJsonArray(text) {
  try {
    const trimmed = text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("JSON Parse Failed:", e.message);
    return [];
  }
}

function safeParseJsonObject(text) {
  try {
    const trimmed = text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (e) {
    console.error("JSON Parse Failed:", e.message);
    return null;
  }
}

async function generateJsonWithFallback(genAI, prompt) {
  for (const modelName of ["gemini-2.5-flash-lite", "gemini-2.5-flash"]) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { responseMimeType: "application/json" }
      });
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      console.error(`⚠️ AI Service Error (${modelName}):`, err.message);
    }
  }
  return null;
}

export async function extractDefinitions(inputText) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("❌ GEMINI_API_KEY is missing in .env");
      return [];
    }

    if (!inputText || inputText.length < 15) return [];

    const genAI = new GoogleGenerativeAI(apiKey);

    const prompt = `
      You are a helpful dictionary assistant. 
      Analyze the text below and identify 1 to 3 difficult, technical, or complex words that actually appear in the text.
      
      Return a JSON array of objects with keys: "word" and "definition".
      
      Constraints:
      1. Definitions must be very short and simple (maximum 8 words).
      2. The word must match exactly as it appears in the text.
      
      Text: "${inputText.substring(0, 600)}"
    `;

    const text = await generateJsonWithFallback(genAI, prompt);
    if (!text) return [];

    const arr = safeParseJsonArray(text);

    return arr
      .filter((x) => x && typeof x.word === "string" && typeof x.definition === "string")
      .slice(0, 3); // Max 3 words hi frontend par bhejo taaki clutter na ho

  } catch (error) {
    console.error("⚠️ AI Service Error:", error.message);
    return [];
  }
}

export async function summarizeArticle(rawTitle, rawContent) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      const title = (rawTitle || "").trim();
      const base = (rawContent || rawTitle || "").toString().replace(/\s+/g, " ").trim();
      const words = base.split(" ").filter(Boolean);
      const summary = words.slice(0, 60).join(" ");
      const tokens = base.split(/\s+/).map(w => w.replace(/[^a-zA-Z]/g, ""));
      const long = [...new Set(tokens.filter(w => w.length > 7))].slice(0, 3);
      const difficultWords = long.map(w => ({ word: w, definition: "Complex term in this story." }));
      const catchy = title.split(/\s+/).slice(0, 9).join(" ");
      return { title: catchy || "Top Story", summary, difficultWords };
    }
    const genAI = new GoogleGenerativeAI(apiKey);
    const prompt = `
Act as a professional news editor.
Rewrite the Title to be catchy and click-worthy (under 10 words).
Summarize the story in exactly 60 words (Simple English, ELI5 style).
Extract 3-5 difficult words with definitions.
Return ONLY JSON with keys: "title", "summary", "difficultWords".
Input:
Title: "${(rawTitle || "").substring(0, 200)}"
Content: "${(rawContent || "").substring(0, 5000)}"
Expected JSON shape:
{ "title": "string", "summary": "string", "difficultWords": [ { "word": "string", "definition": "string" } ] }
`;
    const text = await generateJsonWithFallback(genAI, prompt);
    if (!text) {
      return { title: (rawTitle || "").trim(), summary: (rawContent || "").toString().split(/\s+/).slice(0, 60).join(" "), difficultWords: [] };
    }
    const obj = safeParseJsonObject(text);
    if (!obj) {
      return { title: (rawTitle || "").trim(), summary: (rawContent || "").toString().split(/\s+/).slice(0, 60).join(" "), difficultWords: [] };
    }
    const title = typeof obj.title === "string" ? obj.title.trim() : (rawTitle || "").trim();
    const summary = typeof obj.summary === "string" ? obj.summary.trim() : (rawContent || "").toString().split(/\s+/).slice(0, 60).join(" ");
    const arr = Array.isArray(obj.difficultWords) ? obj.difficultWords : [];
    const difficultWords = arr
      .filter(x => x && typeof x.word === "string" && typeof x.definition === "string")
      .slice(0, 5)
      .map(x => ({ word: x.word, definition: x.definition }));
    return { title, summary, difficultWords };
  } catch (error) {
    console.error("⚠️ AI Service Error:", error.message);
    const base = (rawContent || rawTitle || "").toString().replace(/\s+/g, " ").trim();
    const summary = base.split(" ").slice(0, 60).join(" ");
    return { title: (rawTitle || "").trim(), summary, difficultWords: [] };
  }
}
