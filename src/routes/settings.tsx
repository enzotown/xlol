import { createFileRoute } from "@tanstack/react-router";
import { Shell, useSettings } from "@/components/shell";
import { SEARCH_ENGINES, type SearchEngine } from "@/lib/nebula";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [
    { title: "Settings — Nebula" }, { name: "description", content: "Choose your search engine and proxy mode in Nebula." },
    { property: "og:title", content: "Settings — Nebula" }, { property: "og:description", content: "Nebula settings." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: SettingsPage,
});

function SettingsPage() {
  const [s, set] = useSettings();
  return (
    <Shell>
      <div className="mx-auto w-full max-w-2xl space-y-6 px-6 py-10">
        <h1 className="text-4xl font-bold">Settings<span className="text-primary">.</span></h1>
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-3 font-bold">Search engine</h2>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(SEARCH_ENGINES) as SearchEngine[]).map((k) => (
              <button key={k} onClick={() => set({ engine: k })}
                className={`rounded-lg border px-4 py-2 text-sm font-semibold ${s.engine === k ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}>
                {SEARCH_ENGINES[k].label}
              </button>
            ))}
          </div>
        </section>
        <section className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
          <div><h2 className="font-bold">Stealth mode</h2><p className="text-sm text-muted-foreground">Send every game and app through the proxy, even ones that could load directly.</p></div>
          <button onClick={() => set({ stealth: !s.stealth })} aria-label="Toggle stealth mode"
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${s.stealth ? "bg-primary" : "bg-secondary"}`}>
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-foreground transition-all ${s.stealth ? "left-6" : "left-1"}`} />
          </button>
        </section>
      </div>
    </Shell>
  );
}
