/**
 * Pure client-side Canvas 2D renderer for the downloadable 1080×1920 share card.
 *
 * Draws directly with the Canvas API (no DOM-to-image library), so it is immune
 * to `oklch()` colors, CORS-tainted images and Tailwind internals.
 */
import type { WrappedData } from "@/types/wrapped";

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1920;

const BG_TOP = "#07070c";
const BG_BOTTOM = "#111026";
const LIME = "#b8ff3b";
const CYAN = "#22d3ee";
const VIOLET = "#a855f7";
const AMBER = "#ffb020";
const TEXT = "#f6f6fa";
const MUTED = "rgba(246, 246, 250, 0.6)";
const FAINT = "rgba(246, 246, 250, 0.38)";
const PAD = 84;

export interface ShareCardFonts {
  display: string;
  mono: string;
}

const DEFAULT_FONTS: ShareCardFonts = {
  display: '"Space Grotesk", system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: '"JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, monospace',
};

const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

const numberFormat = new Intl.NumberFormat("en-US");

/** Resolves the next/font families exposed as CSS variables on `<html>`. */
export function resolveShareCardFonts(): ShareCardFonts {
  if (typeof document === "undefined") return DEFAULT_FONTS;
  const styles = getComputedStyle(document.documentElement);
  const display = styles.getPropertyValue("--font-display").trim();
  const mono = styles.getPropertyValue("--font-mono-face").trim();
  return {
    display: display ? `${display}, ${DEFAULT_FONTS.display}` : DEFAULT_FONTS.display,
    mono: mono ? `${mono}, ${DEFAULT_FONTS.mono}` : DEFAULT_FONTS.mono,
  };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string): void {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);
}

/** Shrinks `text` with an ellipsis until it fits `maxWidth` using the current font. */
export function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let chars = Array.from(text);
  while (chars.length > 1 && ctx.measureText(`${chars.join("").trimEnd()}…`).width > maxWidth) {
    chars = chars.slice(0, -1);
  }
  return `${chars.join("").trimEnd()}…`;
}

/** Greedy word wrap, clamped to `maxLines` (last line is ellipsized). */
export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
      continue;
    }
    lines.push(current);
    current = word;
    if (lines.length === maxLines) break;
  }
  if (current && lines.length < maxLines) lines.push(current);

  const consumedAll = lines.join(" ").split(/\s+/).filter(Boolean).length >= words.length;
  return lines.map((line, i) => {
    const isLast = i === lines.length - 1;
    if (isLast && !consumedAll) return fitText(ctx, `${line}…`, maxWidth);
    return fitText(ctx, line, maxWidth);
  });
}

interface StatCell {
  label: string;
  value: string;
  accent: string;
}

function buildStatCells(data: WrappedData): StatCell[] {
  const { stats } = data;
  const fourth: StatCell =
    stats.sampledCommitCount > 0
      ? { label: "Late-Night", value: `${Math.round(stats.lateNightPercentage)}%`, accent: VIOLET }
      : { label: "Top Repo", value: stats.favoriteRepo?.name ?? "—", accent: VIOLET };
  return [
    { label: "Contributions", value: numberFormat.format(stats.totalContributions), accent: LIME },
    {
      label: "Longest Streak",
      value: `${numberFormat.format(stats.longestStreak)} day${stats.longestStreak === 1 ? "" : "s"}`,
      accent: CYAN,
    },
    {
      label: "Peak Month",
      value: stats.busiestMonth.contributions > 0 ? stats.busiestMonth.label : "—",
      accent: AMBER,
    },
    fourth,
  ];
}

/** Draws the full share card onto a 1080×1920 context. */
export function drawShareCard(
  ctx: CanvasRenderingContext2D,
  data: WrappedData,
  fonts: ShareCardFonts = DEFAULT_FONTS,
): void {
  const { user, stats, copy } = data;
  const W = SHARE_CARD_WIDTH;
  const H = SHARE_CARD_HEIGHT;
  const innerW = W - PAD * 2;

  // Background + glows
  const bg = ctx.createLinearGradient(0, 0, W * 0.35, H);
  bg.addColorStop(0, BG_TOP);
  bg.addColorStop(1, BG_BOTTOM);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 120, 160, 720, "rgba(184, 255, 59, 0.16)");
  glow(ctx, W - 80, 760, 760, "rgba(168, 85, 247, 0.2)");
  glow(ctx, W / 2, H + 60, 820, "rgba(34, 211, 238, 0.14)");

  // Top hairline
  const hairline = ctx.createLinearGradient(0, 0, W, 0);
  hairline.addColorStop(0, LIME);
  hairline.addColorStop(0.5, CYAN);
  hairline.addColorStop(1, VIOLET);
  ctx.fillStyle = hairline;
  ctx.fillRect(0, 0, W, 8);

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  // Header: logo chip + label
  let y = 150;
  ctx.fillStyle = LIME;
  roundRect(ctx, PAD, y - 58, 72, 72, 18);
  ctx.fill();
  ctx.fillStyle = BG_TOP;
  ctx.font = `800 28px ${fonts.mono}`;
  ctx.textAlign = "center";
  ctx.fillText("GW", PAD + 36, y - 12);
  ctx.textAlign = "left";
  ctx.fillStyle = LIME;
  ctx.font = `700 32px ${fonts.mono}`;
  ctx.fillText(`GITHUB WRAPPED ${stats.year}`, PAD + 100, y - 12);

  // Identity
  y = 300;
  ctx.fillStyle = TEXT;
  ctx.font = `700 84px ${fonts.display}`;
  ctx.fillText(fitText(ctx, `@${user.username}`, innerW), PAD, y);
  if (user.name) {
    y += 58;
    ctx.fillStyle = MUTED;
    ctx.font = `500 38px ${fonts.display}`;
    ctx.fillText(fitText(ctx, user.name, innerW), PAD, y);
  }

  // Archetype block
  y = 500;
  roundRect(ctx, PAD, y, innerW, 380, 44);
  ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.font = `150px ${EMOJI_FONT}`;
  ctx.fillStyle = TEXT;
  const emojiMaxW = innerW - 80;
  ctx.fillText(fitText(ctx, copy.archetypeEmoji, emojiMaxW), W / 2, y + 170, emojiMaxW);
  ctx.font = `700 60px ${fonts.display}`;
  ctx.fillText(fitText(ctx, copy.archetypeTitle, innerW - 80), W / 2, y + 262);
  ctx.font = `500 32px ${fonts.display}`;
  ctx.fillStyle = MUTED;
  wrapText(ctx, copy.archetypeSubtitle, innerW - 100, 2).forEach((line, i) => {
    ctx.fillText(line, W / 2, y + 316 + i * 40);
  });
  ctx.textAlign = "left";

  // 2×2 stat bento
  y = 930;
  const gap = 28;
  const cellW = (innerW - gap) / 2;
  const cellH = 200;
  buildStatCells(data).forEach((cell, i) => {
    const cx = PAD + (i % 2) * (cellW + gap);
    const cy = y + Math.floor(i / 2) * (cellH + gap);
    roundRect(ctx, cx, cy, cellW, cellH, 32);
    ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = cell.accent;
    ctx.fillRect(cx + 36, cy + 40, 44, 6);
    ctx.font = `700 64px ${fonts.display}`;
    ctx.fillText(fitText(ctx, cell.value, cellW - 72), cx + 36, cy + 128);
    ctx.fillStyle = MUTED;
    ctx.font = `600 24px ${fonts.mono}`;
    ctx.fillText(cell.label.toUpperCase(), cx + 36, cy + 170);
  });

  // Languages
  const QUOTE_Y = 1600;
  y = 1400;
  const languages = stats.topLanguages.slice(0, 6);
  ctx.fillStyle = FAINT;
  ctx.font = `600 24px ${fonts.mono}`;
  ctx.fillText("TOP LANGUAGES", PAD, y);
  y += 28;
  const barH = 22;
  roundRect(ctx, PAD, y, innerW, barH, barH / 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fill();
  if (languages.length > 0) {
    const total = languages.reduce((sum, lang) => sum + lang.percentage, 0) || 1;
    ctx.save();
    roundRect(ctx, PAD, y, innerW, barH, barH / 2);
    ctx.clip();
    let x = PAD;
    for (const lang of languages) {
      const w = (lang.percentage / total) * innerW;
      ctx.fillStyle = lang.color;
      ctx.fillRect(x, y, w + 1, barH);
      x += w;
    }
    ctx.restore();

    // Legend (clamped per item and capped above the quote panel to prevent overlap)
    const legendRowStep = 44;
    const maxLegendY = QUOTE_Y - 36;
    const maxLegendLabelW = Math.min(360, innerW - 28);
    let lx = PAD;
    let ly = y + barH + 48;
    ctx.font = `500 28px ${fonts.display}`;
    for (const lang of languages) {
      const label = fitText(ctx, `${lang.name} ${lang.percentage.toFixed(0)}%`, maxLegendLabelW);
      const itemW = 28 + ctx.measureText(label).width + 36;
      if (lx + itemW > PAD + innerW && lx > PAD) {
        lx = PAD;
        ly += legendRowStep;
      }
      if (ly > maxLegendY) break;
      ctx.fillStyle = lang.color;
      ctx.beginPath();
      ctx.arc(lx + 9, ly - 9, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(246, 246, 250, 0.82)";
      ctx.fillText(label, lx + 28, ly);
      lx += itemW;
    }
  } else {
    ctx.fillStyle = MUTED;
    ctx.font = `500 28px ${fonts.display}`;
    ctx.fillText("No languages detected this year", PAD, y + barH + 48);
  }

  // Share quote
  y = QUOTE_Y;
  roundRect(ctx, PAD, y, innerW, 180, 28);
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.fill();
  ctx.fillStyle = LIME;
  ctx.fillRect(PAD, y + 28, 6, 124);
  ctx.fillStyle = "rgba(246, 246, 250, 0.88)";
  ctx.font = `500 32px ${fonts.display}`;
  const quoteLines = wrapText(ctx, `“${copy.shareQuote}”`, innerW - 90, 3);
  const quoteTop = y + 90 - ((quoteLines.length - 1) * 44) / 2 + 10;
  quoteLines.forEach((line, i) => ctx.fillText(line, PAD + 44, quoteTop + i * 44));

  // Footer
  ctx.fillStyle = FAINT;
  ctx.font = `600 24px ${fonts.mono}`;
  ctx.fillText("github-wrapped", PAD, H - 64);
  ctx.textAlign = "right";
  ctx.fillText(data.isDemo ? `demo · ${stats.year}` : `${stats.year} edition`, W - PAD, H - 64);
  ctx.textAlign = "left";
}

async function loadShareCardFonts(fonts: ShareCardFonts): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    if (typeof document.fonts.load === "function") {
      await Promise.allSettled([
        document.fonts.load(`500 32px ${fonts.display}`),
        document.fonts.load(`700 64px ${fonts.display}`),
        document.fonts.load(`600 24px ${fonts.mono}`),
        document.fonts.load(`700 32px ${fonts.mono}`),
      ]);
    }
    if (document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Fall back to system fonts if the Font Loading API rejects.
  }
}

/** Creates an offscreen canvas with the rendered share card. Browser-only. */
export async function createShareCardCanvas(data: WrappedData): Promise<HTMLCanvasElement> {
  if (typeof document === "undefined") throw new Error("Share card rendering requires a browser.");
  const fonts = resolveShareCardFonts();
  await loadShareCardFonts(fonts);
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_CARD_WIDTH;
  canvas.height = SHARE_CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not supported in this browser.");
  drawShareCard(ctx, data, fonts);
  return canvas;
}

/** Renders the share card and encodes it as a PNG blob. */
export async function renderShareCardBlob(data: WrappedData): Promise<Blob> {
  const canvas = await createShareCardCanvas(data);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG export failed."))), "image/png");
  });
}

export function shareCardFileName(data: WrappedData): string {
  const safeUser = data.user.username.replace(/[^a-zA-Z0-9-]/g, "") || "developer";
  return `github-wrapped-${safeUser}-${data.stats.year}.png`;
}
