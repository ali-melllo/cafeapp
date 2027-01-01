"use client";
import { useEffect, useState } from "react";
import Preload from "@/components/Preload";
import { Provider } from "react-redux";
import { ThemeProvider } from "next-themes";
import { store } from "./store";
import { AuthProvider } from "@/lib/auth";

export function Providers({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <Provider store={store}>
      <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem>
        <AuthProvider><Preload />{ready && children}</AuthProvider>
      </ThemeProvider>
    </Provider>
  );
}
