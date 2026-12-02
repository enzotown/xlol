import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Shell, useSettings } from "@/components/shell";
import { APPS, GAMES, hostOf, proxify, resolveInput } from "@/lib/nebula";

export const Route = createFileRoute("/browse")({
  validateSearch: (s: Record<string, unknown>): { url?: string } =>
    typeof s["url"] === "string" ? { url: s["url"] } : {},
  head: () => ({ meta: [
    { title: "Browser — Nebula" }, { name: "description", content: "Browse any website through the Nebula proxy." },
    { property: "og:title", content: "Browser — Nebula" }, { property: "og:description", content: "Nebula proxy browser." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Browse,
});

const DIRECT = new Set([...GAMES, ...APPS].filter((x) => x.direct).map((x) => x.url));

function Browse() {
  const { url } = Route.useSearch();
  const navigate = useNavigate();
  const [s] = useSettings();
  const [input, setInput] = useState(url ?? "");
  const [key, setKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => { setInput(url ?? ""); setLoading(true); }, [url]);

  const go = (raw: string) => {
    const u = resolveInput(raw, s.engine);
    if (u) navigate({ to: "/browse", search: { url: u } });
  };

  if (!url) {
    return (
      <Shell>
        <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
          <h1 className="text-4xl font-bold">Browser<span className="text-primary">.</span></h1>
          <form onSubmit={(e) => { e.preventDefault(); go(input); }} className="flex w-full max-w-xl overflow-hidden rounded-xl border border-primary/60">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search or enter a link" className="flex-1 bg-card px-4 py-3 outline-none" />
            <button className="bg-primary px-6 font-bold text-primary-foreground">Go</button>
          </form>
        </div>
      </Shell>
    );
  }

  const src = DIRECT.has(url) && !s.stealth ? url : proxify(url);
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-2">
        <div className="flex max-w-xs items-center gap-2 rounded-t-lg border border-b-0 border-border bg-background px-3 py-1.5 text-sm">
          <span className={loading ? "h-2 w-2 animate-pulse rounded-full bg-primary" : "h-2 w-2 rounded-full bg-chart-3"} />
          <span className="truncate">{hostOf(url)}</span>
        </div>
      </div>
      <iframe ref={frame} key={key + src} src={src} title={hostOf(url)} onLoad={() => setLoading(false)}
        className="w-full flex-1 bg-foreground" allow="fullscreen; autoplay; gamepad; clipboard-write" />
      <form onSubmit={(e) => { e.preventDefault(); go(input); }} className="flex items-center gap-1 border-t border-border bg-card px-3 py-2">
        {[
          ["🏠", "Home", () => navigate({ to: "/" })],
          ["←", "Back", () => history.back()],
          ["→", "Forward", () => history.forward()],
          ["⟳", "Reload", () => { setLoading(true); setKey((k) => k + 1); }],
        ].map(([icon, label, fn]) => (
          <button type="button" key={label as string} aria-label={label as string} onClick={fn as () => void}
            className="h-9 w-9 rounded-md text-lg text-muted-foreground hover:bg-secondary hover:text-foreground">{icon as string}</button>
        ))}
        <input value={input} onChange={(e) => setInput(e.target.value)} className="mx-2 h-9 flex-1 rounded-full border border-input bg-background px-4 font-mono text-sm outline-none focus:border-primary" />
        <button type="button" aria-label="New tab" onClick={() => window.open(src, "_blank")} className="h-9 w-9 rounded-md text-muted-foreground hover:bg-secondary">↗</button>
        <button type="button" aria-label="Fullscreen" onClick={() => frame.current?.requestFullscreen()} className="h-9 w-9 rounded-md text-muted-foreground hover:bg-secondary">⛶</button>
      </form>
    </div>
  );
}
