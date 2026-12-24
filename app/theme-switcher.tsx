"use client";

import { Palette } from "lucide-react";
import { useEffect, useState } from "react";

const themes = ["aqua", "sand", "neon"] as const;

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<(typeof themes)[number]>("aqua");

  useEffect(() => {
    const saved = localStorage.getItem("metakit-theme");
    const next = themes.includes(saved as (typeof themes)[number])
      ? (saved as (typeof themes)[number])
      : "aqua";
    setTheme(next);
    document.documentElement.dataset.theme = next;
  }, []);

  function cycleTheme() {
    const index = themes.indexOf(theme);
    const next = themes[(index + 1) % themes.length];
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("metakit-theme", next);
  }

  return (
    <button
      className="theme-switcher"
      type="button"
      onClick={cycleTheme}
      aria-label={`Switch theme. Current theme: ${theme}`}
      title={`Switch Theme · ${theme}`}
    >
      <Palette size={16} />
      <span>Switch Theme</span>
    </button>
  );
}
