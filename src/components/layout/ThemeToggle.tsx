"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Monitor } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!mounted) {
    return (
      <div className="w-9 h-9 rounded-lg border border-border bg-card/50 flex items-center justify-center">
        <Sun className="h-4 w-4 text-muted-foreground animate-pulse" />
      </div>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle theme"
        className="w-9 h-9 rounded-lg border border-border bg-card hover:bg-muted/60 text-foreground flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40"
      >
        {theme === "dark" ? (
          <Moon className="h-4 w-4 text-galactic-accent" />
        ) : theme === "light" ? (
          <Sun className="h-4 w-4 text-amber-500" />
        ) : (
          <Monitor className="h-4 w-4 text-primary" />
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-36 rounded-lg border border-border bg-popover shadow-lg py-1 z-50 animate-fade-in text-xs font-medium">
          <button
            onClick={() => {
              setTheme("light");
              setIsOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 hover:bg-muted/80 transition-colors text-left ${
              theme === "light" ? "text-primary font-semibold" : "text-foreground"
            }`}
          >
            <Sun className="h-3.5 w-3.5 text-amber-500" />
            <span>Light</span>
          </button>
          <button
            onClick={() => {
              setTheme("dark");
              setIsOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 hover:bg-muted/80 transition-colors text-left ${
              theme === "dark" ? "text-primary font-semibold" : "text-foreground"
            }`}
          >
            <Moon className="h-3.5 w-3.5 text-galactic-accent" />
            <span>Dark</span>
          </button>
          <button
            onClick={() => {
              setTheme("system");
              setIsOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 hover:bg-muted/80 transition-colors text-left ${
              theme === "system" ? "text-primary font-semibold" : "text-foreground"
            }`}
          >
            <Monitor className="h-3.5 w-3.5 text-muted-foreground" />
            <span>System</span>
          </button>
        </div>
      )}
    </div>
  );
}
