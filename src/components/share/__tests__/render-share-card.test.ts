import { describe, expect, it } from "vitest";
import { fitText, shareCardFileName, wrapText } from "@/components/share/render-share-card";
import { getMockWrappedData } from "@/lib/mocks/wrapped-mock";

/**
 * Deterministic mock Canvas 2D context where every Unicode code point is 10px wide.
 */
function createMockContext(charWidth = 10): CanvasRenderingContext2D {
  return {
    measureText(text: string): TextMetrics {
      return { width: Array.from(text).length * charWidth } as TextMetrics;
    },
  } as unknown as CanvasRenderingContext2D;
}

describe("fitText", () => {
  const ctx = createMockContext(10);

  it("returns the original text unchanged when it fits within maxWidth", () => {
    expect(fitText(ctx, "TypeScript", 100)).toBe("TypeScript");
    expect(fitText(ctx, "Rust", 200)).toBe("Rust");
  });

  it("truncates long text with an ellipsis to fit within maxWidth", () => {
    const result = fitText(ctx, "The Midnight Architect", 100);
    expect(result.endsWith("…")).toBe(true);
    expect(ctx.measureText(result).width).toBeLessThanOrEqual(100);
  });

  it("trims trailing whitespace before appending the ellipsis", () => {
    // "Hello world" -> maxWidth 60 (6 chars): "Hello…" instead of "Hello …"
    expect(fitText(ctx, "Hello world", 60)).toBe("Hello…");
  });

  it("handles empty input cleanly", () => {
    expect(fitText(ctx, "", 100)).toBe("");
  });

  it("preserves Unicode code points (emoji) without splitting surrogate pairs", () => {
    const result = fitText(ctx, "🦉🚀🔥💻", 30);
    expect(result).toBe("🦉🚀…");
    expect(ctx.measureText(result).width).toBeLessThanOrEqual(30);
  });

  it("terminates gracefully even when maxWidth is narrower than two characters", () => {
    expect(fitText(ctx, "Overflow", 5)).toBe("O…");
  });
});

describe("wrapText", () => {
  const ctx = createMockContext(10);

  it("wraps normal multi-word text across multiple lines within maxWidth", () => {
    const lines = wrapText(ctx, "Shipped code at 2 AM all year long", 130, 4);
    expect(lines).toEqual(["Shipped code", "at 2 AM all", "year long"]);
    for (const line of lines) {
      expect(ctx.measureText(line).width).toBeLessThanOrEqual(130);
    }
  });

  it("caps output to maxLines and ellipsizes the final line when truncated", () => {
    const lines = wrapText(ctx, "One two three four five six seven eight", 100, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1]?.endsWith("…")).toBe(true);
    for (const line of lines) {
      expect(ctx.measureText(line).width).toBeLessThanOrEqual(100);
    }
  });

  it("returns an empty array for empty or whitespace-only input", () => {
    expect(wrapText(ctx, "", 120, 3)).toEqual([]);
    expect(wrapText(ctx, "   \t\n  ", 120, 3)).toEqual([]);
  });

  it("truncates a single oversized word that exceeds maxWidth", () => {
    const lines = wrapText(ctx, "Supercalifragilisticexpialidocious", 100, 2);
    expect(lines).toHaveLength(1);
    expect(lines[0]?.endsWith("…")).toBe(true);
    expect(ctx.measureText(lines[0] ?? "").width).toBeLessThanOrEqual(100);
  });
});

describe("shareCardFileName", () => {
  it("formats a clean filename for a standard GitHub username and year", () => {
    const data = getMockWrappedData("octo-dev", 2026);
    expect(shareCardFileName(data)).toBe("github-wrapped-octo-dev-2026.png");
  });

  it("strips unsafe or non-alphanumeric characters from usernames", () => {
    const base = getMockWrappedData("demo", 2025);
    const data = {
      ...base,
      user: { ...base.user, username: "../evil user!@#$" },
    };
    expect(shareCardFileName(data)).toBe("github-wrapped-eviluser-2025.png");
  });

  it("falls back to 'developer' when sanitization removes all characters", () => {
    const base = getMockWrappedData("demo", 2026);
    const data = {
      ...base,
      user: { ...base.user, username: "!!!   " },
    };
    expect(shareCardFileName(data)).toBe("github-wrapped-developer-2026.png");
  });
});
