import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { articleApi } from "../services/api";
import ArticleCard from "../components/molecules/ArticleCard";
import SearchBox from "../components/molecules/SearchBox";
import { useSearch } from "../hooks/useSearch";

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

// 記事一覧のタブ
const TABS = [
  { id: "all", label: "すべての記事" },
  { id: "new", label: "新着記事" },
  { id: "updated", label: "更新された記事" },
  { id: "notices", label: "更新のお知らせ" },
];

// 日本時間で日時を表示する
function formatDateTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "日時不明";

  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export default function ArticleListPage() {
  const [articles, setArticles] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  // 新着記事の判定時刻を更新する
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  // APIから記事を取得する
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
            "記事を読み込めませんでした。時間をおいて再度お試しください。",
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

  // 既存の検索機能を利用する
  const searchedArticles = useSearch(articles, searchTerm);

  // タブごとに記事を絞り込む
  const visibleArticles = useMemo(() => {
    switch (activeTab) {
      case "new":
        return searchedArticles.filter((article) => {
          const createdTime = new Date(
            `${article.createdAt}T00:00:00+09:00`,
          ).getTime();

          return (
            Number.isFinite(createdTime) &&
            now >= createdTime &&
            now < createdTime + SEVEN_DAYS
          );
        });

      case "updated":
        return searchedArticles
          .filter((article) => article.updatedAt)
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

      default:
        return searchedArticles;
    }
  }, [searchedArticles, activeTab, now]);

  // 更新履歴からお知らせを自動生成する
  const notices = useMemo(() => {
    return searchedArticles
      .flatMap((article) => {
        const history = Array.isArray(article.updateHistory)
          ? article.updateHistory
          : [];

        return history.map((record, index) => ({
          id: `${article.id}-${record.updatedAt}-${index}`,
          articleId: article.id,
          title: article.title,
          updatedAt: record.updatedAt,
          updatedBy: record.updatedBy || article.author,
          updateSummary: record.updateSummary || "記事を更新しました。",
        }));
      })
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }, [searchedArticles]);

  // 該当する記事がない場合のメッセージ
  function getEmptyMessage() {
    if (searchTerm.trim()) {
      return "記事が見つかりません";
    }

    switch (activeTab) {
      case "new":
        return "現在、新着記事はありません。";

      case "updated":
        return "更新された記事はありません。";

      case "notices":
        return "現在、更新のお知らせはありません。";

      default:
        return "記事が見つかりません";
    }
  }

  const resultCount =
    activeTab === "notices" ? notices.length : visibleArticles.length;

  return (
    <section className="page">
      <div className="page-heading">
        <p className="eyebrow">TECHSHARE KNOWLEDGE LIBRARY</p>

        <h1>ナレッジライブラリ</h1>

        <p>知識をつなぎ、組織の力に。</p>
      </div>

      {/* キーワード検索 */}
      <SearchBox value={searchTerm} onChange={setSearchTerm} />

      {/* 表示切り替え */}
      <div
        className="article-tabs"
        role="group"
        aria-label="記事の表示切り替え"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={
              activeTab === tab.id ? "article-tab active" : "article-tab"
            }
            aria-pressed={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 読み込み中 */}
      {isLoading && (
        <p className="status-message" role="status">
          記事を読み込んでいます…
        </p>
      )}

      {/* 通信エラー */}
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

      {/* 表示件数 */}
      {!isLoading && !errorMessage && (
        <p className="result-count" role="status">
          {resultCount}件
        </p>
      )}

      {/* 該当データなし */}
      {!isLoading && !errorMessage && resultCount === 0 && (
        <p className="empty-message">{getEmptyMessage()}</p>
      )}

      {/* 記事一覧 */}
      {!isLoading &&
        !errorMessage &&
        activeTab !== "notices" &&
        visibleArticles.length > 0 && (
          <div className="article-grid">
            {visibleArticles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        )}

      {/* 更新のお知らせ */}
      {!isLoading &&
        !errorMessage &&
        activeTab === "notices" &&
        notices.length > 0 && (
          <div className="notice-list">
            {notices.map((notice) => (
              <article key={notice.id} className="notice-card">
                <div className="notice-header">
                  <span className="notice-label">更新のお知らせ</span>

                  <time dateTime={notice.updatedAt}>
                    {formatDateTime(notice.updatedAt)}
                  </time>
                </div>

                <h2>{notice.title}</h2>

                <p className="notice-author">更新者：{notice.updatedBy}</p>

                <div className="notice-content">
                  <strong>更新内容</strong>
                  <p>{notice.updateSummary}</p>
                </div>

                <Link
                  to={`/articles/${notice.articleId}`}
                  className="notice-link"
                >
                  該当記事を確認する →
                </Link>
              </article>
            ))}
          </div>
        )}
    </section>
  );
}
