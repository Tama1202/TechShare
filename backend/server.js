const express = require("express");
const cors = require("cors");
const fs = require("node:fs/promises");
const path = require("node:path");

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// ローカルではこのPC内だけで利用する。
// Renderに公開するときは環境変数 HOST に 0.0.0.0 を設定する。
const HOST = process.env.HOST || "127.0.0.1";

const DB_PATH = path.join(__dirname, "data", "db.json");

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
      // ブラウザー以外からの呼び出しにはOriginが付かない場合がある。
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("許可されていない接続元です。"));
    },
  })
);

app.use(express.json());

/**
 * db.jsonから記事一覧を読み込む
 */
async function readArticles() {
  const jsonText = await fs.readFile(DB_PATH, "utf8");
  const data = JSON.parse(jsonText);

  if (!Array.isArray(data.articles)) {
    throw new Error("db.jsonのarticlesが配列ではありません。");
  }

  return data.articles;
}

/**
 * 記事一覧をdb.jsonへ保存する
 */
async function writeArticles(articles) {
  const data = { articles };

  await fs.writeFile(
    DB_PATH,
    JSON.stringify(data, null, 2),
    "utf8"
  );
}

/**
 * 日本時間の今日の日付をYYYY-MM-DD形式で返す
 */
function getTodayInJapan() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year").value;
  const month = parts.find((part) => part.type === "month").value;
  const day = parts.find((part) => part.type === "day").value;

  return `${year}-${month}-${day}`;
}

/**
 * 記事一覧を取得する
 * GET /api/articles
 */
app.get("/api/articles", async (req, res, next) => {
  try {
    const articles = await readArticles();

    articles.sort((a, b) =>
      String(b.createdAt).localeCompare(String(a.createdAt))
    );

    res.json(articles);
  } catch (error) {
    next(error);
  }
});

/**
 * IDを指定して記事を取得する
 * GET /api/articles/:id
 */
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

/**
 * 新しい記事を作成する
 * POST /api/articles
 */
app.post("/api/articles", async (req, res, next) => {
  try {
    const body = req.body || {};

    const title =
      typeof body.title === "string" ? body.title.trim() : "";
    const content =
      typeof body.content === "string" ? body.content.trim() : "";
    const author =
      typeof body.author === "string" ? body.author.trim() : "";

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

    const articles = await readArticles();

    const largestId = articles.reduce(
      (max, article) => Math.max(max, Number(article.id) || 0),
      0
    );

    const newArticle = {
      id: largestId + 1,
      title,
      content,
      author,
      createdAt: getTodayInJapan(),
    };

    articles.push(newArticle);
    await writeArticles(articles);

    res.status(201).json(newArticle);
  } catch (error) {
    next(error);
  }
});

/**
 * 記事のタイトルと本文を更新する
 * PUT /api/articles/:id
 */
app.put("/api/articles/:id", async (req, res, next) => {
  try {
    const body = req.body || {};

    const title =
      typeof body.title === "string" ? body.title.trim() : "";
    const content =
      typeof body.content === "string" ? body.content.trim() : "";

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

    const articles = await readArticles();

    const articleIndex = articles.findIndex(
      (item) => String(item.id) === req.params.id
    );

    if (articleIndex === -1) {
      return res.status(404).json({
        message: "記事が見つかりません。",
      });
    }

    const updatedArticle = {
      ...articles[articleIndex],
      title,
      content,
    };

    articles[articleIndex] = updatedArticle;
    await writeArticles(articles);

    res.json(updatedArticle);
  } catch (error) {
    next(error);
  }
});

/**
 * 記事を削除する
 * DELETE /api/articles/:id
 */
app.delete("/api/articles/:id", async (req, res, next) => {
  try {
    const articles = await readArticles();

    const articleIndex = articles.findIndex(
      (item) => String(item.id) === req.params.id
    );

    if (articleIndex === -1) {
      return res.status(404).json({
        message: "記事が見つかりません。",
      });
    }

    articles.splice(articleIndex, 1);
    await writeArticles(articles);

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

/**
 * 存在しないAPIへのアクセスを処理する
 */
app.use("/api", (req, res) => {
  res.status(404).json({
    message: "APIが見つかりません。",
  });
});

/**
 * API内で発生したエラーをJSONで返す
 */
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

app.listen(PORT, HOST, () => {
  console.log(`TechShare APIを起動しました: http://${HOST}:${PORT}`);
});