"use client";

import { createContext, useContext } from "react";

export const EnglishContext = createContext(false);

export function useEnglish() {
  return useContext(EnglishContext);
}
