import { useState } from "react";
import { type Launchable } from "@/lib/nebula";
import { useLaunch } from "./shell";

export function LaunchGrid({ title, items }: { title: string; items: Launchable[] }) {
  const launch = useLaunch();
  const [q, setQ] = useState("");
  const list = items.filter((i) => (i.name + i.tag).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">{title}<span className="text-primary">.</span></h1>
          <p className="text-sm text-muted-foreground">{items.length} available · ⚡ = loads instantly</p>
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${title.toLowerCase()}…`}
          className="h-10 w-64 rounded-lg border border-input bg-card px-4 text-sm outline-none focus:border-primary" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {list.map((g) => (
          <button key={g.url} onClick={() => launch(g.url)}
            className="group flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-5 transition-all hover:-translate-y-1 hover:border-primary/60 hover:shadow-[0_0_24px_-6px_var(--primary)]">
            <span className="text-4xl transition-transform group-hover:scale-110">{g.icon}</span>
            <span className="text-center text-sm font-bold">{g.name}</span>
            <span className="flex gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
              {g.tag}{g.direct && " · ⚡"}{g.openSource && " · OSS"}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
