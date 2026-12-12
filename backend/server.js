const express = require("express");
const cors = require("cors");
const fs = require("node:fs/promises");
const path = require("node:path");

const app = express();

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || "127.0.0.1";

const DB_PATH = path.join(__dirname, "data", "db.json");

// ========================================
// 通信を許可する接続元の設定
// ========================================

const allowedOrigins = new Set([
  "http://localhost:5173",
  ...(process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
]);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("許可されていない接続元です。"));
    },
  })
);

app.use(express.json());

// ========================================
// 記事データの初期値設定
// ========================================

function normalizeArticle(article) {
  return {
    ...article,
    updatedAt: article.updatedAt ?? null,
    updatedBy: article.updatedBy ?? null,
    updateSummary: article.updateSummary ?? "",
    updateHistory: Array.isArray(article.updateHistory)
      ? article.updateHistory
      : [],
  };
}

// ========================================
// 記事データの読み込み
// ========================================

async function readArticles() {
  const jsonText = await fs.readFile(DB_PATH, "utf8");
  const data = JSON.parse(jsonText);

  if (!Array.isArray(data.articles)) {
    throw new Error("記事データの形式が正しくありません。");
  }

  return data.articles.map(normalizeArticle);
}

// ========================================
// 記事データの保存
// ========================================

async function writeArticles(articles) {
  const data = { articles };

  const temporaryPath = `${DB_PATH}.tmp`;

  await fs.writeFile(
    temporaryPath,
    JSON.stringify(data, null, 2),
    "utf8"
  );

  await fs.rename(temporaryPath, DB_PATH);
}

// ========================================
// 同時更新によるデータの上書きを防ぐ
// ========================================

let writeQueue = Promise.resolve();

function queueWrite(task) {
  const result = writeQueue.then(task);

  writeQueue = result.catch(() => {});

  return result;
}

// ========================================
// 日本時間の取得
// ========================================

function getDateTimeInJapan() {
  const now = new Date();

  const japanTime = new Date(
    now.getTime() + 9 * 60 * 60 * 1000
  );

  return (
    japanTime.toISOString().slice(0, 23) + "+09:00"
  );
}

function getTodayInJapan() {
  return getDateTimeInJapan().slice(0, 10);
}

// ========================================
// 文字列の整形
// ========================================

function cleanText(value) {
  return typeof value === "string"
    ? value.trim()
    : "";
}

// ========================================
// 記事一覧取得
// GET /api/articles
// ========================================

app.get("/api/articles", async (req, res, next) => {
  try {
    const articles = await readArticles();

    articles.sort(
      (a, b) =>
        String(b.createdAt).localeCompare(
          String(a.createdAt)
        ) || Number(b.id) - Number(a.id)
    );

    res.json(articles);
  } catch (error) {
    next(error);
  }
});

// ========================================
// 記事詳細取得
// GET /api/articles/:id
// ========================================

app.get("/api/articles/:id", async (req, res, next) => {
  try {
    const articles = await readArticles();

    const article = articles.find(
      (item) => String(item.id) === req.params.id
    );

    if (!article) {
      return res.status(404).json({
        message: "記事が見つかりません。",
      });
    }

    res.json(article);
  } catch (error) {
    next(error);
  }
});

// ========================================
// 記事新規作成
// POST /api/articles
// ========================================

app.post("/api/articles", async (req, res, next) => {
  try {
    const body = req.body || {};

    const title = cleanText(body.title);
    const content = cleanText(body.content);
    const author = cleanText(body.author);

    if (!title) {
      return res.status(400).json({
        message: "タイトルを入力してください。",
      });
    }

    if (!content) {
      return res.status(400).json({
        message: "本文を入力してください。",
      });
    }

    if (!author) {
      return res.status(400).json({
        message: "投稿者を確認してください。",
      });
    }

    const newArticle = await queueWrite(async () => {
      const articles = await readArticles();

      const largestId = articles.reduce(
        (max, article) =>
          Math.max(max, Number(article.id) || 0),
        0
      );

      const article = {
        id: largestId + 1,
        title,
        content,
        author,
        createdAt: getTodayInJapan(),

        // Ver.1.1.0 追加項目
        updatedAt: null,
        updatedBy: null,
        updateSummary: "",
        updateHistory: [],
      };

      articles.push(article);

      await writeArticles(articles);

      return article;
    });

    res.status(201).json(newArticle);
  } catch (error) {
    next(error);
  }
});

// ========================================
// 記事更新・更新履歴の保存
// PUT /api/articles/:id
// ========================================

app.put("/api/articles/:id", async (req, res, next) => {
  try {
    const body = req.body || {};

    const title = cleanText(body.title);
    const content = cleanText(body.content);

    const updateSummary =
      cleanText(body.updateSummary) ||
      "記事を更新しました。";

    const updatedBy = cleanText(body.updatedBy);

    if (!title) {
      return res.status(400).json({
        message: "タイトルを入力してください。",
      });
    }

    if (!content) {
      return res.status(400).json({
        message: "本文を入力してください。",
      });
    }

    const updatedArticle = await queueWrite(async () => {
      const articles = await readArticles();

      const articleIndex = articles.findIndex(
        (item) => String(item.id) === req.params.id
      );

      if (articleIndex === -1) {
        return null;
      }

      const currentArticle = articles[articleIndex];

      // 更新日時をサーバー側で取得
      const updatedAt = getDateTimeInJapan();

      // 旧画面からの更新にも対応
      const editor = updatedBy || currentArticle.author;

      // 今回の更新履歴
      const newHistory = {
        updatedAt,
        updatedBy: editor,
        updateSummary,
      };

      // 過去の履歴を保持
      const updateHistory = [
        newHistory,
        ...currentArticle.updateHistory,
      ];

      // 作成日と投稿者は変更しない
      const article = {
        ...currentArticle,
        title,
        content,
        updatedAt,
        updatedBy: editor,
        updateSummary,
        updateHistory,
      };

      articles[articleIndex] = article;

      await writeArticles(articles);

      return article;
    });

    if (!updatedArticle) {
      return res.status(404).json({
        message: "記事が見つかりません。",
      });
    }

    res.json(updatedArticle);
  } catch (error) {
    next(error);
  }
});

// ========================================
// 記事削除
// DELETE /api/articles/:id
// ========================================

app.delete("/api/articles/:id", async (req, res, next) => {
  try {
    const deleted = await queueWrite(async () => {
      const articles = await readArticles();

      const articleIndex = articles.findIndex(
        (item) => String(item.id) === req.params.id
      );

      if (articleIndex === -1) {
        return false;
      }

      articles.splice(articleIndex, 1);

      await writeArticles(articles);

      return true;
    });

    if (!deleted) {
      return res.status(404).json({
        message: "記事が見つかりません。",
      });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

// ========================================
// 存在しないAPIへのアクセス
// ========================================

app.use("/api", (req, res) => {
  res.status(404).json({
    message: "APIが見つかりません。",
  });
});

// ========================================
// エラー処理
// ========================================

app.use((error, req, res, next) => {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  const status = Number(error.status) || 500;

  if (status === 400) {
    return res.status(400).json({
      message: "送信内容の形式を確認してください。",
    });
  }

  res.status(500).json({
    message: "サーバーでエラーが発生しました。",
  });
});

// ========================================
// サーバー起動
// ========================================

app.listen(PORT, HOST, () => {
  console.log(
    `TechShare APIを起動しました: http://${HOST}:${PORT}`
  );
});