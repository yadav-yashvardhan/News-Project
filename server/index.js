import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import chatRouter from "./routes/chat.js";
import newsRouter from "./routes/news.js";
import seedRouter from "./routes/seed.js";
import mongoose from "mongoose";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:5174",
      "http://localhost:3000",
      "https://news-project-ebon.vercel.app",
    ],
    credentials: false,
  })
);
app.use(express.json({ limit: "1mb" }));

const MONGO_URI = process.env.MONGO_URI;
if (MONGO_URI) {
  mongoose
    .connect(MONGO_URI, { serverSelectionTimeoutMS: 10000 })
    .then(() => console.log("MongoDB connected"))
    .catch((error) => console.error(`MongoDB connection failed: ${error.message}`));
} else {
  console.warn("MONGO_URI not set. News storage disabled.");
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", mongodb: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

app.use("/api/chat", chatRouter);
app.use("/api/news", newsRouter);
app.use("/api/news/seed", seedRouter);

const server = app.listen(PORT, () => {
  console.log(`AI Analyst server listening on http://localhost:${PORT}`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Stop the existing process or set PORT in .env.`);
    process.exit(1);
  }
  throw err;
});
