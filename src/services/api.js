const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || ""
).replace(/\/+$/, "");

/**
 * APIへリクエストを送り、結果を返す
 */
async function request(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error(
      "API接続先が設定されていません。.env.localを確認してください。"
    );
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let errorData = {};

    try {
      errorData = await response.json();
    } catch {
      // エラーの返事がJSONでない場合は、下の共通メッセージを使う
    }

    throw new Error(
      errorData.message ||
        `通信に失敗しました（${response.status}）。`
    );
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

/**
 * 記事API
 */
export const articleApi = {
  // 記事一覧を取得
  getAll() {
    return request("/api/articles");
  },

  // IDを指定して記事を取得
  getById(id) {
    return request(`/api/articles/${encodeURIComponent(id)}`);
  },

  // 新しい記事を作成
  create(article) {
    return request("/api/articles", {
      method: "POST",
      body: JSON.stringify(article),
    });
  },

  // 記事を更新
  update(id, article) {
    return request(`/api/articles/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(article),
    });
  },

  // 記事を削除
  delete(id) {
    return request(`/api/articles/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};