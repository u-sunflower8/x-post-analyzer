"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { ChartColumn, Menu, PenLine, ScrollText, Search, Smartphone, Trophy, X } from "lucide-react";
import { BrandMark } from "@/components/layout/BrandMark";

const NAV_ITEMS = [
  { href: "/draft-check", label: "投稿案チェック", icon: PenLine },
  { href: "/", label: "バズ検索", icon: Search },
  { href: "/dashboard", label: "ダッシュボード", icon: ChartColumn },
  { href: "/own-posts", label: "自分の投稿", icon: ScrollText },
  { href: "/analysis", label: "勝ちパターン分析", icon: Trophy },
  { href: "/devices", label: "端末", icon: Smartphone },
];

function isActive(href: string, pathname: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/**
 * X-style top bar. Wide screens show the menu as tabs with a black bar under the
 * current page; phones get a hamburger that slides the menu in from the left.
 */
export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const signingIn = pathname === "/login";
  const current = NAV_ITEMS.find((item) => isActive(item.href, pathname));

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-[53px] max-w-6xl items-center gap-2 px-2 sm:px-4 lg:gap-6">
        {!signingIn && (
          <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
            <DialogPrimitive.Trigger
              className="inline-flex size-10 items-center justify-center rounded-full text-foreground hover:bg-foreground/[0.06] focus-visible:outline-2 focus-visible:outline-ring lg:hidden"
              aria-label="メニューを開く"
            >
              <Menu className="size-6" strokeWidth={2.2} />
            </DialogPrimitive.Trigger>
            <DialogPrimitive.Portal>
              <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/40 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
              <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 flex w-[min(300px,85vw)] flex-col bg-background shadow-[0_0_24px_rgb(0_0_0/0.18)] outline-none duration-200 data-open:animate-in data-open:slide-in-from-left data-closed:animate-out data-closed:slide-out-to-left">
                <div className="flex h-[53px] items-center justify-between border-b border-border px-4">
                  <DialogPrimitive.Title className="flex items-center gap-2.5 text-[17px] font-extrabold tracking-tight">
                    <BrandMark className="h-7 w-7" />
                    Buzz Analyzer
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Close
                    className="inline-flex size-9 items-center justify-center rounded-full hover:bg-foreground/[0.06] focus-visible:outline-2 focus-visible:outline-ring"
                    aria-label="メニューを閉じる"
                  >
                    <X className="size-5" strokeWidth={2.2} />
                  </DialogPrimitive.Close>
                </div>
                <DialogPrimitive.Description className="sr-only">ページを選んで移動します</DialogPrimitive.Description>
                <nav className="flex-1 overflow-y-auto py-2" aria-label="メニュー">
                  {NAV_ITEMS.map((item) => {
                    const active = isActive(item.href, pathname);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-5 px-5 py-3.5 text-[19px] tracking-tight transition-colors hover:bg-foreground/[0.04] ${
                          active ? "font-extrabold text-foreground" : "font-medium text-secondary-foreground"
                        }`}
                      >
                        <Icon className="size-6 shrink-0" strokeWidth={active ? 2.6 : 1.9} />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          </DialogPrimitive.Root>
        )}

        <Link href="/draft-check" className="flex shrink-0 items-center gap-2.5 rounded-full pr-2" aria-label="Buzz Analyzer">
          <BrandMark className="h-8 w-8" />
          <span className="text-[17px] font-extrabold tracking-tight text-foreground max-lg:hidden">Buzz Analyzer</span>
        </Link>

        {!signingIn && current && (
          <span className="truncate text-[17px] font-extrabold tracking-tight text-foreground lg:hidden">
            {current.label}
          </span>
        )}

        {!signingIn && (
          <nav className="ml-auto flex h-full items-stretch max-lg:hidden" aria-label="メニュー">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center px-4 text-[15px] whitespace-nowrap transition-colors hover:bg-foreground/[0.04] ${
                    active ? "font-bold text-foreground" : "font-medium text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 left-1/2 h-[3px] w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-full bg-foreground" />
                  )}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
