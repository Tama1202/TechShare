import { useEffect, useState } from "react";
import { articleApi } from "../services/api";
import ArticleCard from "../components/molecules/ArticleCard";
import SearchBox from "../components/molecules/SearchBox";
import { useSearch } from "../hooks/useSearch";

export default function ArticleListPage() {
  const [articles, setArticles] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadArticles() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const result = await articleApi.getAll();

        if (isMounted) {
          setArticles(Array.isArray(result) ? result : []);
        }
      } catch {
        if (isMounted) {
          setErrorMessage(
            "記事を読み込めませんでした。時間をおいて再度お試しください。"
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadArticles();

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  const visibleArticles = useSearch(articles, searchTerm);

  return (
    <section className="page">
      <div className="page-heading">
        <p className="eyebrow">TECHSHARE KNOWLEDGE LIBRARY</p>
        <h1>ナレッジライブラリ</h1>
        <p>知識をつなぎ、組織の力に。</p>
      </div>

      <SearchBox value={searchTerm} onChange={setSearchTerm} />

      {isLoading && (
        <p className="status-message" role="status">
          記事を読み込んでいます…
        </p>
      )}

      {!isLoading && errorMessage && (
        <div className="error-message" role="alert">
          <p>{errorMessage}</p>
          <button
            type="button"
            onClick={() => setReloadKey((currentKey) => currentKey + 1)}
          >
            もう一度読み込む
          </button>
        </div>
      )}

      {!isLoading && !errorMessage && visibleArticles.length === 0 && (
        <p className="empty-message">記事が見つかりません</p>
      )}

      {!isLoading && !errorMessage && visibleArticles.length > 0 && (
        <div className="article-grid">
          {visibleArticles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </section>
  );
}