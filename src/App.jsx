import { Link, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import Layout from "./components/templates/Layout";
import ArticleCreatePage from "./pages/ArticleCreatePage";
import ArticleDetailPage from "./pages/ArticleDetailPage";
import ArticleEditPage from "./pages/ArticleEditPage";
import ArticleListPage from "./pages/ArticleListPage";

function RequireLogin({ children }) {
  const { isLoggedIn } = useAuth();

  if (!isLoggedIn) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function NotFoundPage() {
  return (
    <section className="page">
      <h1>ページが見つかりません</h1>
      <Link to="/">記事一覧へ戻る</Link>
    </section>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<ArticleListPage />} />

        <Route
          path="/articles/:id"
          element={<ArticleDetailPage />}
        />

        <Route
          path="/create"
          element={
            <RequireLogin>
              <ArticleCreatePage />
            </RequireLogin>
          }
        />

        <Route
          path="/articles/:id/edit"
          element={
            <RequireLogin>
              <ArticleEditPage />
            </RequireLogin>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}