"use client";

import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Opens X's post screen with the text filled in, to post right away. X has no API for its
 * drafts, and the X app does not reliably offer 「下書きを保存」 on a screen opened this way, so
 * drafts are kept in this app's draft box (DraftsSection) instead.
 * On a phone it tries the X app first and falls back to the web page.
 */
export function openInX(text: string) {
  const web = `https://x.com/intent/post?text=${encodeURIComponent(text)}`;
  if (!/iPhone|iPad|Android/i.test(navigator.userAgent)) {
    window.open(web, "_blank", "noopener");
    return;
  }
  const fallback = window.setTimeout(() => {
    if (document.visibilityState === "visible") window.location.href = web;
  }, 1500);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.visibilityState === "hidden") window.clearTimeout(fallback);
    },
    { once: true },
  );
  window.location.href = `twitter://post?message=${encodeURIComponent(text)}`;
}

export function OpenInXButton({
  text,
  size = "sm",
  variant = "ghost",
}: {
  text: string;
  size?: "sm" | "default";
  variant?: "ghost" | "outline";
}) {
  return (
    <Button size={size} variant={variant} onClick={() => openInX(text)} disabled={!text.trim()}>
      <Send className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
      Xで開く
    </Button>
  );
}
