import { useState } from "react";
import { Theme } from "./theme";
export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(
    () => localStorage.getItem("uniprint-theme") === "dark",
  );
  function toggle() {
    setDark(!dark);
    localStorage.setItem("uniprint-theme", dark ? "light" : "dark");
  }
  return <Theme.Provider value={{ dark, toggle }}>{children}</Theme.Provider>;
}
