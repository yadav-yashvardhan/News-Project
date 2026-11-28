# Inshorts AI

A smart news reader powered by Gemini AI.

## Features
- 📰 Live top headlines from NewsAPI (US Technology)
- 🤖 AI-summarized articles with ELI5 style summaries
- 🔍 Deep Dive — Gemini researches any article in depth when you click "Read with AI"
- 💬 Ask AI anything about a news story
- 🎙️ Talk with AI — voice conversation about any news article
- ⚖️ Bias Check — detects political framing in news
- 📖 Double-click any word for its AI-powered meaning (Gemini)
- 🟣 Difficult word highlighting with pre-extracted definitions

## Tech Stack
- **Frontend:** React 19, Vite 6, Tailwind CSS v4
- **Backend:** Node.js, Express, Mongoose (MongoDB Atlas)
- **AI:** Google Gemini API (`gemini-2.5-flash`, `gemini-2.5-flash-lite`)
- **News:** NewsAPI

## Setup

### 1. Clone the repo
```bash
git clone https://github.com/yadav-yashvardhan/News-Project.git
cd News-Project
```

### 2. Install dependencies
```bash
# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### 3. Configure environment variables
Create `server/.env`:
```env
PORT=4000
MONGO_URI=your_mongodb_atlas_uri
NEWS_API_KEY=your_newsapi_key
GEMINI_API_KEY=your_gemini_api_key
```

### 4. Run the project

**Terminal 1 — Start the server:**
```bash
cd server
npm start
```

**Terminal 2 — Start the client:**
```bash
cd client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Notes
- If MongoDB Atlas is not configured, the app falls back to in-memory article storage automatically.
- Gemini Free Tier has rate limits (20 req/day for `gemini-2.5-flash-lite`, 5 req/min for `gemini-2.5-flash`). The app falls back to `dictionaryapi.dev` for word definitions when quota is exceeded.
