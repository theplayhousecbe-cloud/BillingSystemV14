import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { storage } from "@/lib/storage";

export function applyTheme(_t: string) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.remove("dark");
}

export function ThemeToggle() {
  useEffect(() => {
    applyTheme("light");
  }, []);
  
  // Return nothing, hiding the theme toggle entirely
  return null;
}
