"use client";

import * as React from "react";
import Link from "next/link";
import { User, Settings, ShieldCheck, LogOut, ChevronDown } from "lucide-react";

export function UserMenu({
  user = {
    name: "Meghana Kumari",
    id: "G3D-EMP-001",
    role: "ADMIN / HR",
    email: "admin@galactic-3d.com",
  },
  onLogoutClick,
}: {
  user?: {
    name: string;
    id: string;
    role: string;
    email: string;
  };
  onLogoutClick?: () => void;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 p-1.5 rounded-xl border border-border hover:bg-muted/60 transition-colors focus:outline-none"
      >
        <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/30 flex items-center justify-center font-bold text-xs">
          {user.name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .slice(0, 2)}
        </div>
        <div className="hidden sm:block text-left">
          <p className="text-xs font-semibold text-foreground leading-tight">{user.name}</p>
          <p className="text-[10px] font-mono text-muted-foreground">{user.id}</p>
        </div>
        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-popover shadow-xl py-1.5 z-50 animate-fade-in text-xs font-medium">
          <div className="px-3.5 py-2.5 border-b border-border">
            <p className="text-xs font-semibold text-foreground">{user.name}</p>
            <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                {user.role}
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">{user.id}</span>
            </div>
          </div>

          <div className="py-1">
            <Link
              href="/profile"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2 text-foreground hover:bg-muted transition-colors"
            >
              <User className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Personal Profile</span>
            </Link>
            <Link
              href="/settings"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2 text-foreground hover:bg-muted transition-colors"
            >
              <Settings className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Settings & Preferences</span>
            </Link>
          </div>

          <div className="border-t border-border pt-1">
            <button
              onClick={() => {
                setIsOpen(false);
                onLogoutClick?.();
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-destructive hover:bg-destructive/10 transition-colors text-left"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
