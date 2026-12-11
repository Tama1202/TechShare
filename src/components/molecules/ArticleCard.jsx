import { Link } from "react-router-dom";

export default function ArticleCard({ article }) {
  const content = String(article.content || "");
  const excerpt =
    content.length > 120 ? `${content.slice(0, 120)}…` : content;

  return (
    <Link
      to={`/articles/${article.id}`}
      className="article-card"
    >
      <h2>{article.title}</h2>

      <p className="article-excerpt">{excerpt}</p>

      <div className="article-meta">
        <span>{article.author}</span>
        <time dateTime={article.createdAt}>
          {article.createdAt}
        </time>
      </div>
    </Link>
  );
}