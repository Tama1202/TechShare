import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

/**
 * アプリ全体でログイン状態を共有する
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  function login() {
    setUser({ name: "Tech Taro" });
  }

  function logout() {
    setUser(null);
  }

  const value = {
    user,
    isLoggedIn: Boolean(user),
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * 画面や部品からログイン状態を取得する
 */
export function useAuth() {
  const context = useContext(AuthContext);

  if (context === null) {
    throw new Error(
      "useAuthはAuthProviderの内側で使用してください。"
    );
  }

  return context;
}