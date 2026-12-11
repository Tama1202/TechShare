import { useMemo } from "react";

const EMPTY_ARTICLES = [];

/**
 * 記事のタイトルと本文から検索する
 */
export function useSearch(articles = EMPTY_ARTICLES, searchTerm = "") {
  return useMemo(() => {
    const safeArticles = Array.isArray(articles) ? articles : [];
    const normalizedSearchTerm = searchTerm.trim().toLowerCase();

    // 検索語が空なら、すべての記事を返す
    if (!normalizedSearchTerm) {
      return safeArticles;
    }

    return safeArticles.filter((article) => {
      const title = String(article.title || "").toLowerCase();
      const content = String(article.content || "").toLowerCase();

      return (
        title.includes(normalizedSearchTerm) ||
        content.includes(normalizedSearchTerm)
      );
    });
  }, [articles, searchTerm]);
}