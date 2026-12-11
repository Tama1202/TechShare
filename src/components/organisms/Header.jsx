import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

export default function Header() {
  const { user, isLoggedIn, login, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogin() {
    login();
    navigate("/");
  }

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="site-header">
      <Link to="/" className="site-logo">
        TechShare
      </Link>

      <nav className="header-actions" aria-label="メインメニュー">
        {isLoggedIn ? (
          <>
            <span className="welcome-message">
              ようこそ、{user.name}さん
            </span>

            <Link to="/create" className="header-link">
              記事を書く
            </Link>

            <button
              type="button"
              className="header-button"
              onClick={handleLogout}
            >
              ログアウト
            </button>
          </>
        ) : (
          <button
            type="button"
            className="header-button"
            onClick={handleLogin}
          >
            ログイン
          </button>
        )}
      </nav>
    </header>
  );
}