/**
 * GET /api/og/[username]?year=2026&demo=true
 *
 * Dynamic 1200×630 Open Graph card. Only text and shapes are rendered (no
 * remote avatar fetches) so generation stays fast and reliable. Any failure
 * falls back to a branded card with status 200 so unfurls never break.
 */
import { ImageResponse } from "next/og";
import type { ReactElement, ReactNode } from "react";
import { getWrappedResult, isDemoFlag, parseWrappedYear } from "@/lib/wrapped";
import { DEFAULT_WRAPPED_YEAR, type WrappedData } from "@/types/wrapped";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const WIDTH = 1200;
const HEIGHT = 630;
const SUCCESS_CACHE_CONTROL = "public, s-maxage=3600, stale-while-revalidate=86400";
const FALLBACK_CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=3600";

const BG = "#07070c";
const LIME = "#b8ff3b";
const CYAN = "#22d3ee";
const VIOLET = "#a855f7";
const MUTED = "rgba(246, 246, 250, 0.6)";

interface RouteContext {
  params: Promise<{ username: string }>;
}

const numberFormat = new Intl.NumberFormat("en-US");

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        backgroundColor: BG,
        backgroundImage: `radial-gradient(circle at 8% 10%, rgba(184,255,59,0.22), transparent 45%), radial-gradient(circle at 95% 15%, rgba(168,85,247,0.28), transparent 50%), radial-gradient(circle at 60% 110%, rgba(34,211,238,0.2), transparent 50%)`,
        color: "#f6f6fa",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: 6,
          display: "flex",
          backgroundImage: `linear-gradient(90deg, ${LIME}, ${CYAN}, ${VIOLET})`,
        }}
      />
      {children}
    </div>
  );
}

function Brand({ year }: { year: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          backgroundColor: LIME,
          color: BG,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 18,
          fontWeight: 800,
        }}
      >
        GW
      </div>
      <div style={{ display: "flex", fontSize: 22, letterSpacing: 6, color: LIME, fontWeight: 700 }}>
        {`GITHUB WRAPPED ${year}`}
      </div>
    </div>
  );
}

function StatTile({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        padding: "18px 22px",
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.14)",
        backgroundColor: "rgba(255,255,255,0.05)",
      }}
    >
      <div style={{ display: "flex", fontSize: 44, fontWeight: 800, color: accent }}>{value}</div>
      <div style={{ display: "flex", fontSize: 18, color: MUTED, letterSpacing: 2 }}>{label.toUpperCase()}</div>
    </div>
  );
}

function WrappedCard({ data }: { data: WrappedData }) {
  const { user, stats, copy } = data;
  const languages = stats.topLanguages.slice(0, 3);
  const languageTotal = languages.reduce((sum, lang) => sum + lang.percentage, 0) || 1;
  return (
    <Frame>
      <div style={{ display: "flex", width: "100%", height: "100%", padding: "56px 64px 48px", gap: 48 }}>
        {/* Left column: identity + archetype + quote */}
        <div style={{ display: "flex", flexDirection: "column", flex: 1.15, justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <Brand year={stats.year} />
            <div style={{ display: "flex", fontSize: 60, fontWeight: 800, letterSpacing: -1 }}>
              {truncate(`@${user.username}`, 22)}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <div style={{ display: "flex", fontSize: 64, marginRight: 6 }}>{copy.archetypeEmoji}</div>
              <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", fontSize: 36, fontWeight: 700, color: "#ffffff" }}>
                  {truncate(copy.archetypeTitle, 34)}
                </div>
                <div style={{ display: "flex", fontSize: 20, color: MUTED }}>{truncate(copy.archetypeSubtitle, 60)}</div>
              </div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              padding: "18px 22px",
              borderRadius: 18,
              borderLeft: `4px solid ${LIME}`,
              backgroundColor: "rgba(0,0,0,0.35)",
              fontSize: 22,
              lineHeight: 1.4,
              color: "rgba(246,246,250,0.85)",
            }}
          >
            {`“${truncate(copy.shareQuote, 150)}”`}
          </div>
        </div>

        {/* Right column: stats + languages + repo */}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 18 }}>
          <div style={{ display: "flex", gap: 18 }}>
            <StatTile label="Contributions" value={numberFormat.format(stats.totalContributions)} accent={LIME} />
            <StatTile label="Day streak" value={numberFormat.format(stats.longestStreak)} accent={CYAN} />
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
              padding: "20px 22px",
              borderRadius: 22,
              border: "1px solid rgba(255,255,255,0.14)",
              backgroundColor: "rgba(255,255,255,0.05)",
            }}
          >
            <div style={{ display: "flex", fontSize: 18, color: MUTED, letterSpacing: 2 }}>TOP LANGUAGES</div>
            {languages.length > 0 ? (
              <div style={{ display: "flex", width: "100%", height: 12, borderRadius: 6, overflow: "hidden" }}>
                {languages.map((lang) => (
                  <div
                    key={lang.name}
                    style={{ display: "flex", width: `${Math.max((lang.percentage / languageTotal) * 100, 2)}%`, backgroundColor: lang.color }}
                  />
                ))}
              </div>
            ) : null}
            {languages.length > 0 ? (
              languages.map((lang) => (
                <div key={lang.name} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 24 }}>
                  <div style={{ display: "flex", width: 16, height: 16, borderRadius: 8, backgroundColor: lang.color }} />
                  <div style={{ display: "flex", flex: 1 }}>{truncate(lang.name, 22)}</div>
                  <div style={{ display: "flex", color: MUTED }}>{`${lang.percentage.toFixed(0)}%`}</div>
                </div>
              ))
            ) : (
              <div style={{ display: "flex", fontSize: 22, color: MUTED }}>No languages detected</div>
            )}
          </div>
          {stats.favoriteRepo ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px 22px",
                borderRadius: 22,
                border: `1px solid ${VIOLET}66`,
                backgroundColor: "rgba(168,85,247,0.12)",
              }}
            >
              <div style={{ display: "flex", fontSize: 18, color: MUTED, letterSpacing: 2 }}>TOP REPO</div>
              <div style={{ display: "flex", fontSize: 26, fontWeight: 700 }}>
                {truncate(stats.favoriteRepo.name, 26)}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </Frame>
  );
}

function FallbackCard({ year }: { year: number }) {
  return (
    <Frame>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          gap: 26,
        }}
      >
        <Brand year={year} />
        <div style={{ display: "flex", fontSize: 84, fontWeight: 800, letterSpacing: -2 }}>Your Year in Code</div>
        <div style={{ display: "flex", fontSize: 30, color: MUTED }}>
          Commits, streaks, languages & an AI-roasted developer archetype.
        </div>
      </div>
    </Frame>
  );
}

/** Renders eagerly so rendering failures can still be caught and replaced by the fallback. */
async function render(element: ReactElement, cacheControl: string): Promise<Response> {
  const image = new ImageResponse(element, { width: WIDTH, height: HEIGHT });
  const body = await image.arrayBuffer();
  return new Response(body, {
    status: 200,
    headers: { "Content-Type": "image/png", "Cache-Control": cacheControl },
  });
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const rawYear = searchParams.get("year");
  const year = parseWrappedYear(rawYear) ?? DEFAULT_WRAPPED_YEAR;

  try {
    const { username } = await context.params;
    const result = await getWrappedResult(username, rawYear, { demo: isDemoFlag(searchParams.get("demo")) });
    if (result.ok) return await render(<WrappedCard data={result.data} />, SUCCESS_CACHE_CONTROL);
  } catch (error) {
    console.error("[og] Failed to render wrapped card, serving fallback:", error);
  }

  return render(<FallbackCard year={year} />, FALLBACK_CACHE_CONTROL);
}
