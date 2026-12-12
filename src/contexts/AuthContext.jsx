import { createContext, useContext } from "react";

// ログイン状態を共有するためのContext
export const AuthContext = createContext(null);

/**
 * 各画面からログイン状態を取得する
 */
export function useAuth() {
  const context = useContext(AuthContext);

  if (context === null) {
    throw new Error(
      "useAuthはAuthProviderの内部で使用してください。"
    );
  }

  return context;
}