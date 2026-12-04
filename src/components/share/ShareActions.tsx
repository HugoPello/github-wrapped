"use client";

import { Check, Download, Loader2, Share2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { WrappedData } from "@/types/wrapped";
import { renderShareCardBlob, shareCardFileName } from "./render-share-card";

export interface ShareActionsProps {
  data: WrappedData;
}

type DownloadState = "idle" | "rendering" | "saved" | "error";

const noopSubscribe = () => () => undefined;

/** `true` only on the client when the Web Share API exists (server snapshot is `false` → no hydration mismatch). */
function useCanNativeShare(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false,
  );
}

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function currentUrl(): string {
  return typeof window === "undefined" ? "" : window.location.href;
}

export function ShareActions({ data }: ShareActionsProps) {
  const [downloadState, setDownloadState] = useState<DownloadState>("idle");
  const canNativeShare = useCanNativeShare();
  const resetTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    },
    [],
  );

  const scheduleReset = useCallback((delayMs: number) => {
    if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => setDownloadState("idle"), delayMs);
  }, []);

  const handleDownload = useCallback(async () => {
    if (downloadState === "rendering") return;
    setDownloadState("rendering");
    let resetDelay = 2200;
    try {
      const blob = await renderShareCardBlob(data);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = shareCardFileName(data);
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setDownloadState("saved");
    } catch (error) {
      console.error("[share] PNG export failed:", error);
      setDownloadState("error");
      resetDelay = 5000;
    }
    scheduleReset(resetDelay);
  }, [data, downloadState, scheduleReset]);

  const handleShareOnX = useCallback(() => {
    const params = new URLSearchParams({ text: data.copy.shareQuote, url: currentUrl() });
    window.open(`https://twitter.com/intent/tweet?${params.toString()}`, "_blank", "noopener,noreferrer");
  }, [data.copy.shareQuote]);

  const handleNativeShare = useCallback(async () => {
    const title = `My GitHub Wrapped ${data.stats.year}`;
    const shareData: ShareData = { title, text: data.copy.shareQuote, url: currentUrl() };
    try {
      if (typeof navigator.canShare === "function" && typeof File !== "undefined") {
        try {
          const blob = await renderShareCardBlob(data);
          const file = new File([blob], shareCardFileName(data), { type: "image/png" });
          const withFile: ShareData = { ...shareData, files: [file] };
          if (navigator.canShare(withFile)) {
            await navigator.share(withFile);
            return;
          }
        } catch (fileError) {
          if (fileError instanceof DOMException && fileError.name === "AbortError") return;
          // Fall through to link-only native share if file attachment fails (e.g. Safari gesture expiry)
        }
      }
      await navigator.share(shareData);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.error("[share] Native share failed:", error);
    }
  }, [data]);

  const downloadLabel =
    downloadState === "rendering"
      ? "Rendering…"
      : downloadState === "saved"
        ? "Saved!"
        : downloadState === "error"
          ? "Export failed — retry"
          : "Download PNG";

  const buttonBase =
    "inline-flex h-11 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-60";

  return (
    <div className="flex flex-col gap-2" data-story-interactive="true">
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloadState === "rendering"}
        aria-live="polite"
        className={`${buttonBase} w-full border border-[#22d3ee]/40 bg-[#22d3ee]/12 text-[#a5f3fc] hover:bg-[#22d3ee]/20`}
      >
        {downloadState === "rendering" ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : downloadState === "saved" ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Download className="h-4 w-4" aria-hidden="true" />
        )}
        {downloadLabel}
      </button>
      <div className={`grid gap-2 ${canNativeShare ? "grid-cols-2" : "grid-cols-1"}`}>
        <button
          type="button"
          onClick={handleShareOnX}
          className={`${buttonBase} border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]`}
        >
          <XLogo className="h-3.5 w-3.5" />
          Share on X
        </button>
        {canNativeShare ? (
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={downloadState === "rendering"}
            className={`${buttonBase} border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]`}
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share
          </button>
        ) : null}
      </div>
    </div>
  );
}
