import { Link } from "react-router-dom";
import ArticleBadges from "../atoms/ArticleBadges";

// 更新日時を日本時間で表示する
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

// 一覧表示用にMarkdownの記号を取り除く
function createExcerpt(content) {
  const plainText = String(content || "")
    // 見出し
    .replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "")

    // 箇条書き
    .replace(/^[ \t]*[-*+][ \t]+/gm, "")

    // 番号付きリスト
    .replace(/^[ \t]*\d+[.)][ \t]+/gm, "")

    // 引用
    .replace(/^[ \t]*>+[ \t]*/gm, "")

    // 画像の説明文を残す
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")

    // リンクの表示文字を残す
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")

    // 太字
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")

    // 斜体
    .replace(/\*([^*\n]+)\*/g, "$1")

    // コードブロックの囲み
    .replace(/^[ \t]*```.*$/gm, "")

    // インラインコード
    .replace(/`([^`\n]+)`/g, "$1")

    // 水平線
    .replace(/^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$/gm, "")

    // 改行や連続する空白を整理
    .replace(/\s+/g, " ")
    .trim();

  // 最大120文字まで表示する
  const characters = Array.from(plainText);

  return characters.length > 120
    ? `${characters.slice(0, 120).join("")}…`
    : plainText;
}

export default function ArticleCard({ article }) {
  const excerpt = createExcerpt(article.content);

  return (
    <Link
      to={`/articles/${article.id}`}
      className="article-card"
    >
      {/* 新着・更新バッジ */}
      <ArticleBadges article={article} />

      {/* 記事タイトル */}
      <h2>{article.title}</h2>

      {/* Markdown記号を整理した本文の抜粋 */}
      <p className="article-excerpt">
        {excerpt}
      </p>

      {/* 最新の更新内容 */}
      {article.updatedAt && (
        <div className="article-card-update">
          <p className="article-card-update-label">
            最新の更新内容
          </p>

          <p className="article-card-update-summary">
            {article.updateSummary ||
              "記事を更新しました。"}
          </p>

          <p className="article-card-updated-by">
            更新者：{article.updatedBy || article.author}
          </p>
        </div>
      )}

      {/* 投稿者・作成日 */}
      <div className="article-meta">
        <span>{article.author}</span>

        <span>
          作成日：
          <time dateTime={article.createdAt}>
            {article.createdAt}
          </time>
        </span>
      </div>

      {/* 最終更新日時 */}
      {article.updatedAt && (
        <div className="article-card-updated-at">
          最終更新：
          <time dateTime={article.updatedAt}>
            {formatDateTime(article.updatedAt)}
          </time>
        </div>
      )}
    </Link>
  );
}