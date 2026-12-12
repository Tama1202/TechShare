import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { articleApi } from "../services/api";
import ArticleBadges from "../components/atoms/ArticleBadges";

// 更新日時を日本時間で表示する
function formatDateTime(value) {
  if (!value) return "未更新";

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

export default function ArticleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();

  const [article, setArticle] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadArticle() {
      setIsLoading(true);
      setErrorMessage("");
      setArticle(null);

      try {
        const result = await articleApi.getById(id);

        if (isMounted) {
          setArticle(result);
        }
      } catch {
        if (isMounted) {
          setErrorMessage(
            "記事を取得できませんでした。記事一覧へ戻ってください。"
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadArticle();

    return () => {
      isMounted = false;
    };
  }, [id]);

  async function handleDelete() {
    const confirmed = window.confirm(
      "この記事を削除しますか？"
    );

    if (!confirmed) return;

    setIsDeleting(true);
    setErrorMessage("");

    try {
      await articleApi.delete(id);
      navigate("/", { replace: true });
    } catch {
      setErrorMessage(
        "記事を削除できませんでした。時間をおいて再度お試しください。"
      );
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <section className="page">
        <p className="status-message" role="status">
          記事を読み込んでいます…
        </p>
      </section>
    );
  }

  if (!article) {
    return (
      <section className="page">
        <p className="error-message" role="alert">
          {errorMessage || "記事が見つかりません。"}
        </p>

        <Link to="/">記事一覧へ戻る</Link>
      </section>
    );
  }

  const canManageArticle =
    isLoggedIn && user?.name === article.author;

  const updateHistory = Array.isArray(article.updateHistory)
    ? [...article.updateHistory].sort(
        (a, b) =>
          new Date(b.updatedAt) - new Date(a.updatedAt)
      )
    : [];

  return (
    <article className="page article-detail">
      <Link to="/" className="back-link">
        ← 記事一覧へ戻る
      </Link>

      <header className="article-detail-header">
        <ArticleBadges article={article} />

        <h1>{article.title}</h1>

        <div className="article-meta">
          <span>投稿者：{article.author}</span>

          <span>
            作成日：
            <time dateTime={article.createdAt}>
              {article.createdAt}
            </time>
          </span>
        </div>

        {article.updatedAt && (
          <div className="article-update-info">
            <p>
              <strong>最終更新日時：</strong>
              <time dateTime={article.updatedAt}>
                {formatDateTime(article.updatedAt)}
              </time>
            </p>

            <p>
              <strong>更新者：</strong>
              {article.updatedBy || article.author}
            </p>

            <p>
              <strong>更新内容：</strong>
              {article.updateSummary ||
                "記事を更新しました。"}
            </p>
          </div>
        )}
      </header>

      {canManageArticle && (
        <div className="article-actions">
          <Link
            to={`/articles/${article.id}/edit`}
            className="action-link"
          >
            編集
          </Link>

          <button
            type="button"
            className="danger-button"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? "削除中…" : "削除"}
          </button>
        </div>
      )}

      {errorMessage && (
        <p className="error-message" role="alert">
          {errorMessage}
        </p>
      )}

      <div className="markdown-content">
        <ReactMarkdown>
          {article.content || ""}
        </ReactMarkdown>
      </div>

      {updateHistory.length > 0 && (
        <section className="update-history-section">
          <details className="update-history">
            <summary>
              更新履歴（{updateHistory.length}件）
            </summary>

            <ol className="update-history-list">
              {updateHistory.map((history, index) => (
                <li
                  key={`${history.updatedAt}-${index}`}
                  className="update-history-item"
                >
                  <div className="update-history-meta">
                    <time dateTime={history.updatedAt}>
                      {formatDateTime(history.updatedAt)}
                    </time>

                    <span>
                      更新者：
                      {history.updatedBy || article.author}
                    </span>
                  </div>

                  <p className="update-history-summary">
                    {history.updateSummary ||
                      "記事を更新しました。"}
                  </p>
                </li>
              ))}
            </ol>
          </details>
        </section>
      )}
    </article>
  );
}