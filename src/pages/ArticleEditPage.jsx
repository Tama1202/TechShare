import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { articleApi } from "../services/api";

export default function ArticleEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();

  const [article, setArticle] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [updateSummary, setUpdateSummary] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    let isMounted = true;

    async function loadArticle() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const result = await articleApi.getById(id);

        if (isMounted) {
          setArticle(result);
          setTitle(result.title || "");
          setContent(result.content || "");
          setUpdateSummary("");
        }
      } catch {
        if (isMounted) {
          setArticle(null);
          setErrorMessage(
            "記事を読み込めませんでした。記事一覧へ戻ってください。",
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

  // 日本時間で日時を表示
  function formatDateTime(value) {
    if (!value) return "未更新";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "未更新";

    return new Intl.DateTimeFormat("ja-JP", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  }

  // 記事更新処理
  async function handleSubmit(event) {
    event.preventDefault();

    if (isSaving) return;

    if (!isLoggedIn || user?.name !== article?.author) {
      setErrorMessage("この記事を編集する権限がありません。");
      return;
    }

    const nextErrors = {};

    if (!title.trim()) {
      nextErrors.title = "タイトルを入力してください。";
    }

    if (!content.trim()) {
      nextErrors.content = "本文を入力してください。";
    }

    setValidationErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      await articleApi.update(id, {
        title: title.trim(),
        content: content.trim(),
        updatedBy: user.name,
        updateSummary: updateSummary.trim(),
      });

      navigate(`/articles/${id}`);
    } catch {
      setErrorMessage(
        "記事を更新できませんでした。時間をおいて再度お試しください。",
      );
    } finally {
      setIsSaving(false);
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

  const canEditArticle = isLoggedIn && user?.name === article.author;

  if (!canEditArticle) {
    return (
      <section className="page">
        <h1>この記事を編集できません</h1>

        <p>投稿者本人としてログインしているか確認してください。</p>

        <Link to={`/articles/${article.id}`}>記事詳細へ戻る</Link>
      </section>
    );
  }

  return (
    <section className="page">
      <Link to={`/articles/${article.id}`} className="back-link">
        ← 記事詳細へ戻る
      </Link>

      <div className="page-heading">
        <p className="eyebrow">UPDATE KNOWLEDGE</p>
        <h1>記事の編集</h1>
      </div>

      {errorMessage && (
        <p className="error-message" role="alert">
          {errorMessage}
        </p>
      )}

      <form className="article-form" onSubmit={handleSubmit}>
        {/* 記事の基本情報 */}
        <div className="edit-article-info">
          <p>作成者：{article.author}</p>
          <p>作成日：{article.createdAt}</p>

          <p>
            最終更新日時：
            {formatDateTime(article.updatedAt)}
          </p>

          <p>今回の更新者：{user.name}</p>
        </div>

        {/* タイトル */}
        <div className="form-field">
          <label htmlFor="article-title">タイトル</label>

          <input
            id="article-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={Boolean(validationErrors.title)}
            aria-describedby={
              validationErrors.title ? "title-error" : undefined
            }
          />

          {validationErrors.title && (
            <p id="title-error" className="field-error" role="alert">
              {validationErrors.title}
            </p>
          )}
        </div>

        {/* 本文 */}
        <div className="form-field">
          <label htmlFor="article-content">本文（Markdown対応）</label>

          <textarea
            id="article-content"
            rows="12"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            aria-invalid={Boolean(validationErrors.content)}
            aria-describedby={
              validationErrors.content ? "content-error" : undefined
            }
          />

          {validationErrors.content && (
            <p id="content-error" className="field-error" role="alert">
              {validationErrors.content}
            </p>
          )}
        </div>

        {/* 更新内容入力欄 */}
        <div className="form-field">
          <label htmlFor="update-summary">更新内容（任意）</label>

          <textarea
            id="update-summary"
            rows="3"
            maxLength={200}
            value={updateSummary}
            onChange={(event) => setUpdateSummary(event.target.value)}
            placeholder="例：申請手順の変更に伴い、提出期限の説明を修正しました。"
            aria-describedby="update-summary-help"
          />

          <small id="update-summary-help" className="field-help">
            変更した箇所や理由を入力してください。
            更新履歴とお知らせに表示されます。
          </small>

          <small
            className={`character-count ${
              updateSummary.length >= 200
                ? "count-limit"
                : updateSummary.length >= 180
                  ? "count-warning"
                  : ""
            }`}
          >
            {updateSummary.length} / 200文字
            {updateSummary.length >= 200 && (
              <span>（入力上限に達しました）</span>
            )}
          </small>
        </div>

        {/* 本文プレビュー */}
        <section className="markdown-preview" aria-label="本文プレビュー">
          <h2>プレビュー</h2>

          {content.trim() ? (
            <ReactMarkdown>{content}</ReactMarkdown>
          ) : (
            <p className="preview-placeholder">
              本文を入力すると、ここにプレビューが表示されます。
            </p>
          )}
        </section>

        {/* 操作ボタン */}
        <div className="form-actions">
          <Link to={`/articles/${article.id}`} className="secondary-button">
            キャンセル
          </Link>

          <button type="submit" className="primary-button" disabled={isSaving}>
            {isSaving ? "更新中…" : "更新する"}
          </button>
        </div>
      </form>
    </section>
  );
}
