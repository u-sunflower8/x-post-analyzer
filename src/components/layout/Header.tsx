"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/draft-check", label: "投稿案チェック" },
  { href: "/", label: "バズ検索" },
  { href: "/dashboard", label: "ダッシュボード" },
  { href: "/own-posts", label: "自分の投稿" },
  { href: "/analysis", label: "勝ちパターン分析" },
  { href: "/devices", label: "端末" },
];

export function Header() {
  const pathname = usePathname();
  const signingIn = pathname === "/login";

  return (
    <header className="sticky top-0 z-10 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="X Buzz Analyzer">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
            X
          </span>
          <span className="hidden text-sm font-bold tracking-tight text-primary sm:inline">
            X Buzz Analyzer
          </span>
        </Link>
        {!signingIn && <nav className="-mr-4 flex min-w-0 items-center gap-1 overflow-x-auto pr-4 [scrollbar-width:none] sm:mr-0 sm:gap-2 sm:pr-0">
          {NAV_ITEMS.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-primary hover:text-primary-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>}
      </div>
    </header>
  );
}
