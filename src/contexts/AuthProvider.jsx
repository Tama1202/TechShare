import { useState } from "react";
import { AuthContext } from "./AuthContext";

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