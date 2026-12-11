import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { articleApi } from "../services/api";

export default function ArticleCreatePage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [validationErrors, setValidationErrors] = useState({});

  async function handleSubmit(event) {
    event.preventDefault();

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

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      await articleApi.create({
        title: title.trim(),
        content: content.trim(),
        author: user?.name || "",
      });

      navigate("/");
    } catch {
      setErrorMessage(
        "記事を投稿できませんでした。入力内容を確認して再度お試しください。"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="page">
      <Link to="/" className="back-link">
        ← 記事一覧へ戻る
      </Link>

      <div className="page-heading">
        <p className="eyebrow">SHARE YOUR KNOWLEDGE</p>
        <h1>記事を書く</h1>
        <p>仕事で得た知識や工夫を共有しましょう。</p>
      </div>

      {errorMessage && (
        <p className="error-message" role="alert">
          {errorMessage}
        </p>
      )}

      <form className="article-form" onSubmit={handleSubmit}>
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

        <div className="form-field">
          <label htmlFor="article-content">本文（Markdown対応）</label>
          <textarea
            id="article-content"
            rows="12"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder={"## 見出し\n\n- リスト"}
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

        <div className="form-actions">
          <Link to="/" className="secondary-button">
            キャンセル
          </Link>

          <button
            type="submit"
            className="primary-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? "投稿中…" : "投稿する"}
          </button>
        </div>
      </form>
    </section>
  );
}