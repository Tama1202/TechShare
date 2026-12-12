import { useEffect, useState } from "react";

// 7日間をミリ秒に変換
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

export default function ArticleBadges({ article }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  if (!article) return null;

  // 作成日の日本時間0時を基準に判定
  const createdTime = article.createdAt
    ? new Date(`${article.createdAt}T00:00:00+09:00`).getTime()
    : NaN;

  // 最終更新日時を基準に判定
  const updatedTime = article.updatedAt
    ? new Date(article.updatedAt).getTime()
    : NaN;

  // 作成日を含む7日間
  const isNew =
    Number.isFinite(createdTime) &&
    now >= createdTime &&
    now < createdTime + SEVEN_DAYS;

  // 最終更新から7日間
  const isUpdated =
    Number.isFinite(updatedTime) &&
    now >= updatedTime &&
    now < updatedTime + SEVEN_DAYS;

  if (!isNew && !isUpdated) return null;

  return (
    <div className="article-badges">
      {isNew && (
        <span className="badge badge-new">
          NEW
        </span>
      )}

      {isUpdated && (
        <span className="badge badge-updated">
          更新あり
        </span>
      )}
    </div>
  );
}