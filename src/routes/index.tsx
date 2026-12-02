import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Logo, Shell, useLaunch, useSettings } from "@/components/shell";
import { HOME_TILES, SEARCH_ENGINES, resolveInput, type SearchEngine } from "@/lib/nebula";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Nebula — Games, Apps & Proxy Browser" },
    { name: "description", content: "Nebula: search the web, play games and open apps through a fast proxy browser." },
    { property: "og:title", content: "Nebula — Games, Apps & Proxy Browser" },
    { property: "og:description", content: "Search, play and browse through Nebula." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Home,
});

function Home() {
  const [s, set] = useSettings();
  const launch = useLaunch();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  return (
    <Shell>
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-20">
        <span aria-hidden className="pointer-events-none absolute select-none text-[22vw] font-bold leading-none text-foreground/[0.03]">Nebula.</span>
        <div className="relative flex w-full max-w-3xl flex-col items-center gap-8">
          <Logo big />
          <form onSubmit={(e) => { e.preventDefault(); const u = resolveInput(q, s.engine); if (u) launch(u); }}
            className="relative flex w-full rounded-xl border-2 border-primary/70 bg-card shadow-[0_0_40px_-8px_var(--primary)]">
            <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1 border-r border-border px-4 text-sm font-semibold text-muted-foreground">
              {SEARCH_ENGINES[s.engine].label} ▾
            </button>
            {open && (
              <div className="absolute left-0 top-full z-10 mt-2 rounded-lg border border-border bg-popover p-1">
                {(Object.keys(SEARCH_ENGINES) as SearchEngine[]).map((k) => (
                  <button type="button" key={k} onClick={() => { set({ engine: k }); setOpen(false); }}
                    className="block w-full rounded px-4 py-2 text-left text-sm hover:bg-secondary">{SEARCH_ENGINES[k].label}</button>
                ))}
              </div>
            )}
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search or enter a link"
              className="min-w-0 flex-1 bg-transparent px-4 py-4 text-lg outline-none placeholder:text-muted-foreground" />
            <button className="rounded-r-lg bg-primary px-8 font-bold text-primary-foreground hover:bg-primary/90">Search</button>
          </form>
          <div className="flex flex-wrap justify-center gap-6">
            {HOME_TILES.map((t) => {
              const inner = (
                <>
                  <span className="grid h-16 w-16 place-items-center rounded-full border border-border bg-card text-2xl transition-all group-hover:-translate-y-1 group-hover:border-primary/60">{t.icon}</span>
                  <span className="text-sm text-muted-foreground group-hover:text-foreground">{t.label}</span>
                </>
              );
              return t.to ? (
                <Link key={t.label} to={t.to} className="group flex flex-col items-center gap-2">{inner}</Link>
              ) : (
                <button key={t.label} onClick={() => launch(t.url!)} className="group flex flex-col items-center gap-2">{inner}</button>
              );
            })}
          </div>
        </div>
      </div>
    </Shell>
  );
}
