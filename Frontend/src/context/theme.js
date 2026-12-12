import { createContext, useContext } from "react";
export const Theme = createContext(null);
export const useTheme = () => useContext(Theme);
