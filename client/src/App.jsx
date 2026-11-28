import { useEffect, useState } from "react";
import AIAnalystSidebar from "./components/AIAnalystSidebar";
import NewsCard from "./components/NewsCard";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

export default function App() {
  const [activeArticle, setActiveArticle] = useState(null);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    async function fetchNews() {
      try {
        const refreshResponse = await fetch(`${API_URL}/api/news/reset`, { signal: controller.signal });
        if (refreshResponse.ok) {
          const response = await fetch(`${API_URL}/api/news/all`, { signal: controller.signal });
          if (!response.ok) throw new Error("Failed to load news");
          const data = await response.json();
          setArticles(Array.isArray(data) ? data : []);
          return;
        }
        const fallbackResponse = await fetch(`${API_URL}/api/news/top-headlines`, { signal: controller.signal });
        if (!fallbackResponse.ok) {
          const details = await refreshResponse.json().catch(() => ({}));
          throw new Error(details.error || "Unable to refresh news");
        }
        const fallbackData = await fallbackResponse.json();
        setArticles(Array.isArray(fallbackData.articles) ? fallbackData.articles : []);
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message || "Unable to fetch news");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    fetchNews();
    return () => controller.abort();
  }, []);

  return <main className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black font-sans">
    <header className="sticky top-0 z-20 bg-gray-900/80 backdrop-blur-md border-b border-gray-800 shadow-lg"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center shadow-md"><span className="text-white font-bold text-xl">I</span></div><div><h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">Inshorts AI</h1><p className="text-xs text-gray-500">Stay informed, stay ahead</p></div></div>{!loading && articles.length > 0 && <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-purple-950 rounded-lg border border-purple-800"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" /><span className="text-sm font-medium text-gray-300">{articles.length} stories</span></div>}</div></header>
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {loading && <div className="flex flex-col items-center justify-center py-20"><div className="w-16 h-16 border-4 border-purple-900 border-t-purple-500 rounded-full animate-spin mb-4" /><p className="text-gray-400 font-medium">Refreshing news with AI...</p></div>}
      {error && !loading && <div className="max-w-xl mx-auto mt-10 p-6 rounded-xl bg-red-900/30 border border-red-700 text-red-100"><h2 className="text-xl font-bold mb-2">News cannot be loaded</h2><p>{error}</p><p className="mt-3 text-sm text-red-200">The project needs a valid MongoDB Atlas database-user username and password in <code>server/.env</code>.</p></div>}
      {!loading && !error && articles.length === 0 && <div className="text-center py-20 text-gray-400">No articles available at the moment.</div>}
      {!loading && articles.length > 0 && <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{articles.map((article, index) => <NewsCard key={article._id || index} title={article.title} description={article.description} urlToImage={article.urlToImage} source={article.source?.name || "News"} publishedAt={article.publishedAt} difficultWords={article.difficultWords || []} onOpen={() => setActiveArticle(article)} />)}</div>}
    </section>
    {activeArticle && <AIAnalystSidebar article={activeArticle} onClose={() => setActiveArticle(null)} />}
  </main>;
}
