import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { articleApi } from "../services/api";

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

      try {
        const result = await articleApi.getById(id);

        if (isMounted) {
          setArticle(result);
        }
      } catch {
        if (isMounted) {
          setErrorMessage(
            "記事を表示できませんでした。記事一覧へ戻ってください。"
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
    const confirmed = window.confirm("この記事を削除しますか？");

    if (!confirmed) {
      return;
    }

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

  return (
    <article className="page article-detail">
      <Link to="/" className="back-link">
        ← 記事一覧へ戻る
      </Link>

      <header className="article-detail-header">
        <h1>{article.title}</h1>

        <div className="article-meta">
          <span>{article.author}</span>
          <time dateTime={article.createdAt}>
            {article.createdAt}
          </time>
        </div>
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
        <ReactMarkdown>{article.content || ""}</ReactMarkdown>
      </div>
    </article>
  );
}