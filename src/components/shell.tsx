import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/nebula";

export function useSettings() {
  const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("nebula-settings");
      if (raw) setS({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) });
    } catch {}
  }, []);
  const update = (p: Partial<Settings>) => {
    setS((o) => {
      const n = { ...o, ...p };
      localStorage.setItem("nebula-settings", JSON.stringify(n));
      return n;
    });
  };
  return [s, update] as const;
}

export function Logo({ big = false }: { big?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={big ? "text-6xl font-bold tracking-tight sm:text-7xl" : "text-2xl font-bold"}>
        Nebula<span className="text-primary">.</span>
      </span>
      <span className="rounded-full border border-primary/50 bg-primary/15 px-2 py-0.5 font-mono text-[11px] text-primary">v2.0</span>
    </span>
  );
}

const NAV = [
  { to: "/games", label: "🎮 Games" },
  { to: "/apps", label: "🧩 Apps" },
  { to: "/browse", label: "🌐 Browser" },
  { to: "/settings", label: "⚙️ Settings" },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <div className="h-[3px] bg-gradient-to-r from-chart-3 via-primary to-chart-5" />
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-6 py-4">
        <Link to="/" className="min-w-0"><Logo /></Link>
        <nav className="flex gap-1 overflow-x-auto">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} search={n.to === "/browse" ? { url: undefined } : undefined as never}
              className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{ className: "text-foreground bg-secondary" }}>
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="flex flex-wrap items-center justify-end gap-3 px-6 py-4 text-xs text-muted-foreground">
        <span>© 2026 Nebula Network</span><span>·</span>
        <Link to="/settings" className="hover:text-foreground">Settings</Link><span>·</span>
        <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-foreground">GitHub</a><span>·</span>
        <a href="https://lovable.dev" target="_blank" rel="noreferrer" className="rounded-md border border-border bg-card px-2 py-1 font-semibold text-foreground">Made with ❤ Lovable</a>
      </footer>
    </div>
  );
}

export function useLaunch() {
  const navigate = useNavigate();
  return (url: string) => navigate({ to: "/browse", search: { url } });
}
