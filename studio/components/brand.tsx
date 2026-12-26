"use client";
import { Moon, Sun, Layers } from "lucide-react";
import Link from "next/link";
export function Theme() {
  return (
    <button
      className="icon theme"
      aria-label="Đổi giao diện sáng tối"
      onClick={() => {
        const root = document.documentElement;
        root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
        try {
          localStorage.studioTheme = root.dataset.theme;
        } catch {}
      }}
    >
      <Sun />
      <Moon />
    </button>
  );
}
export function Brand() {
  return (
    <Link href="/storefront" className="brand" aria-label="AI Business Studio">
      <i>
        <Layers />
      </i>
      <span>AI Business Studio</span>
    </Link>
  );
}
