import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nebula VPN — Gaming Proxy Browser" },
      {
        name: "description",
        content:
          "Nebula is a neon gaming VPN proxy browser. Pick a node, connect the tunnel, and browse any site through an encrypted proxied channel.",
      },
      { property: "og:title", content: "Nebula VPN — Gaming Proxy Browser" },
      {
        property: "og:description",
        content:
          "Nebula is a neon gaming VPN proxy browser. Pick a node, connect the tunnel, and browse any site through an encrypted proxied channel.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const u = new URL(withScheme);
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

const QUICK_LINKS = [
  { label: "Twitch", letter: "T", url: "https://www.twitch.tv" },
  { label: "Steam", letter: "S", url: "https://store.steampowered.com" },
  { label: "Discord", letter: "D", url: "https://discord.com" },
  { label: "YouTube", letter: "Y", url: "https://www.youtube.com" },
  { label: "Reddit", letter: "R", url: "https://www.reddit.com" },
  { label: "Epic Games", letter: "E", url: "https://www.epicgames.com" },
  { label: "IGN", letter: "I", url: "https://www.ign.com" },
  { label: "Wikipedia", letter: "W", url: "https://www.wikipedia.org" },
];

const GAMES: { label: string; icon: string; tag: string; url: string }[] = [
  { label: "2048", icon: "🔢", tag: "Puzzle", url: "https://play2048.co" },
  { label: "Slither.io", icon: "🐍", tag: "IO · Multiplayer", url: "https://slither.io" },
  { label: "Krunker", icon: "🔫", tag: "FPS", url: "https://krunker.io" },
  { label: "Skribbl.io", icon: "✏️", tag: "Party", url: "https://skribbl.io" },
  { label: "Paper.io", icon: "🟦", tag: "IO", url: "https://paper-io.com" },
  { label: "Lichess", icon: "♟️", tag: "Chess", url: "https://lichess.org" },
  { label: "Tetris", icon: "🧱", tag: "Arcade", url: "https://tetr.io" },
  { label: "CrazyGames", icon: "🎲", tag: "Game hub", url: "https://www.crazygames.com" },
  { label: "Poki", icon: "🕹️", tag: "Game hub", url: "https://poki.com" },
];

type Node = {
  id: string;
  city: string;
  country: string;
  flag: string;
  ping: number;
  load: number;
};

const NODES: Node[] = [
  { id: "US-EAST-01", city: "New York", country: "USA", flag: "🇺🇸", ping: 12, load: 24 },
  { id: "US-WEST-04", city: "Los Angeles", country: "USA", flag: "🇺🇸", ping: 38, load: 41 },
  { id: "EU-NORTH-02", city: "Stockholm", country: "Sweden", flag: "🇸🇪", ping: 21, load: 18 },
  { id: "EU-WEST-07", city: "Amsterdam", country: "Netherlands", flag: "🇳🇱", ping: 27, load: 55 },
  { id: "UK-LDN-03", city: "London", country: "UK", flag: "🇬🇧", ping: 31, load: 33 },
  { id: "AP-JP-05", city: "Tokyo", country: "Japan", flag: "🇯🇵", ping: 96, load: 62 },
  { id: "AP-SG-01", city: "Singapore", country: "Singapore", flag: "🇸🇬", ping: 112, load: 29 },
  { id: "SA-BR-02", city: "São Paulo", country: "Brazil", flag: "🇧🇷", ping: 84, load: 47 },
];

function GlobeIcon() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z" />
    </svg>
  );
}

function ShieldIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3l7 3v6c0 4.4-3 8.2-7 9-4-.8-7-4.6-7-9V6l7-3z" />
      <path d="M9.5 12.2l1.8 1.8 3.4-3.6" />
    </svg>
  );
}

function fakeIp(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 100000;
  return `${(h % 200) + 23}.${(h % 251) + 2}.${(h % 199) + 11}.${(h % 240) + 5}`;
}

function formatTime(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

type Status = "off" | "connecting" | "on";

function Index() {
  const [input, setInput] = useState("");
  const [current, setCurrent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [stalled, setStalled] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Browsing history + bookmarks
  const [history, setHistory] = useState<string[]>([]);
  const [hIndex, setHIndex] = useState(-1);
  const [favs, setFavs] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);

  // VPN state
  const [status, setStatus] = useState<Status>("off");
  const [node, setNode] = useState<Node>(NODES[0]!);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [tab, setTab] = useState<"games" | "sites">("games");
  const [uptime, setUptime] = useState(0);
  const [ping, setPing] = useState(node.ping);
  const [down, setDown] = useState(0);
  const [up, setUp] = useState(0);
  const [killSwitch, setKillSwitch] = useState(true);
  const [blockAds, setBlockAds] = useState(true);
  const [blocked, setBlocked] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const pushLog = (line: string) =>
    setLog((l) => [`> ${line}`, ...l].slice(0, 6));

  // Restore bookmarks / recents
  useEffect(() => {
    try {
      const f = localStorage.getItem("nebula.favs");
      const r = localStorage.getItem("nebula.recent");
      if (f) setFavs(JSON.parse(f) as string[]);
      if (r) setRecent(JSON.parse(r) as string[]);
    } catch {
      /* ignore */
    }
  }, []);

  const persistFavs = (next: string[]) => {
    setFavs(next);
    try {
      localStorage.setItem("nebula.favs", JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  // Watchdog: if a page takes too long, tell the user instead of spinning forever
  useEffect(() => {
    if (!loading) {
      setStalled(false);
      return;
    }
    const slow = setTimeout(() => setStalled(true), 6000);
    const dead = setTimeout(() => {
      setLoading(false);
      setFailed(true);
    }, 20000);
    return () => {
      clearTimeout(slow);
      clearTimeout(dead);
    };
  }, [loading, current, reloadKey]);

  // Live telemetry while connected
  useEffect(() => {
    if (status !== "on") return;
    timer.current = setInterval(() => {
      setUptime((t) => t + 1);
      setPing(Math.max(4, node.ping + Math.round((Math.random() - 0.5) * 10)));
      setDown(Number((40 + Math.random() * 180).toFixed(1)));
      setUp(Number((10 + Math.random() * 60).toFixed(1)));
      if (blockAds && Math.random() > 0.6)
        setBlocked((b) => b + Math.ceil(Math.random() * 3));
    }, 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [status, node, blockAds]);

  const connect = (target: Node = node) => {
    setNode(target);
    setStatus("connecting");
    setUptime(0);
    setBlocked(0);
    pushLog(`handshake → ${target.id} (${target.city})`);
    setTimeout(() => pushLog("key exchange: ChaCha20-Poly1305 OK"), 500);
    setTimeout(() => {
      setStatus("on");
      pushLog(`tunnel established · exit ip ${fakeIp(target.id)}`);
    }, 1400);
  };

  const disconnect = () => {
    setStatus("off");
    setUptime(0);
    setDown(0);
    setUp(0);
    pushLog("tunnel closed · traffic unprotected");
    if (killSwitch) setCurrent(null);
  };

  const open = (url: string) => {
    setError(null);
    setFailed(false);
    setCurrent(url);
    setInput(url);
    setLoading(true);
  };

  const go = (raw: string) => {
    if (status !== "on" && killSwitch) {
      setError("Kill switch active — connect the tunnel before browsing.");
      return;
    }
    const url = normalizeUrl(raw);
    if (!url) {
      setError("Invalid target — enter a valid address, e.g. twitch.tv");
      return;
    }
    open(url);
    setHistory((h) => [...h.slice(0, hIndex + 1), url]);
    setHIndex((i) => i + 1);
    setRecent((r) => {
      const next = [url, ...r.filter((x) => x !== url)].slice(0, 8);
      try {
        localStorage.setItem("nebula.recent", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    pushLog(`route ${new URL(url).hostname} via ${node.id}`);
  };

  const back = () => {
    if (hIndex <= 0) return;
    const i = hIndex - 1;
    setHIndex(i);
    open(history[i]!);
  };

  const forward = () => {
    if (hIndex >= history.length - 1) return;
    const i = hIndex + 1;
    setHIndex(i);
    open(history[i]!);
  };

  const reload = () => {
    setFailed(false);
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const toggleFav = () => {
    if (!current) return;
    persistFavs(
      favs.includes(current)
        ? favs.filter((f) => f !== current)
        : [current, ...favs].slice(0, 12),
    );
  };

  const exitIp = status === "on" ? fakeIp(node.id) : "—.—.—.—";

  /* ---------------- Browsing view ---------------- */
  if (current) {
    const host = (() => {
      try {
        return new URL(current).hostname;
      } catch {
        return current;
      }
    })();
    return (
      <div className="flex h-screen flex-col bg-background font-display text-foreground">
        <div className="border-b border-border bg-card">
          <div className="flex items-center gap-2 px-4 py-2.5">
            <button
              onClick={() => setCurrent(null)}
              className="rounded-md border border-border px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
            >
              ◈ Nebula
            </button>
            <button
              onClick={back}
              disabled={hIndex <= 0}
              aria-label="Back"
              className="rounded-md border border-border px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-neon-cyan disabled:opacity-30"
            >
              ←
            </button>
            <button
              onClick={forward}
              disabled={hIndex >= history.length - 1}
              aria-label="Forward"
              className="rounded-md border border-border px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-neon-cyan disabled:opacity-30"
            >
              →
            </button>
            <button
              onClick={reload}
              aria-label="Reload"
              className="rounded-md border border-border px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-neon-cyan"
            >
              ⟳
            </button>
            <form
              className="flex flex-1 items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                go(input);
              }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="h-9 flex-1 rounded-md border border-input bg-background px-3 font-mono text-sm outline-none placeholder:text-muted-foreground focus:border-ring"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
              <button
                type="button"
                onClick={toggleFav}
                aria-label="Bookmark"
                className={`h-9 rounded-md border border-border px-3 text-sm transition-colors ${
                  favs.includes(current)
                    ? "text-neon-fuchsia"
                    : "text-muted-foreground hover:text-neon-fuchsia"
                }`}
              >
                ★
              </button>
              <button
                type="submit"
                className="h-9 rounded-md bg-primary px-4 text-xs font-bold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-neon-cyan/80"
              >
                Go
              </button>
            </form>
          </div>
          {/* VPN status strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border bg-muted/30 px-4 py-1.5 font-mono text-[11px]">
            <span className="flex items-center gap-1.5 text-green-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" />
              {status === "on" ? "PROTECTED" : "UNPROTECTED"}
            </span>
            <span className="text-muted-foreground">
              {node.flag} {node.id}
            </span>
            <span className="text-neon-cyan/70">EXIT {exitIp}</span>
            <span className="text-muted-foreground">{ping} ms</span>
            <span className="text-neon-fuchsia/70">↓ {down} Mb/s</span>
            <span className="text-muted-foreground">
              SESSION {formatTime(uptime)}
            </span>
            {blockAds && (
              <span className="text-muted-foreground">BLOCKED {blocked}</span>
            )}
            <button
              onClick={disconnect}
              className="ml-auto rounded border border-destructive/50 px-2 py-0.5 font-bold uppercase tracking-widest text-destructive hover:bg-destructive/10"
            >
              Disconnect
            </button>
          </div>
          {loading && (
            <div className="flex items-center gap-2 border-t border-border bg-muted/40 px-4 py-1.5 font-mono text-xs text-neon-cyan">
              <span className="h-2 w-2 animate-pulse rounded-full bg-neon-cyan" />
              {stalled
                ? `Still tunneling ${host} — big sites take a moment…`
                : `Tunneling → ${host}`}
            </div>
          )}
        </div>
        {failed ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="font-mono text-sm text-destructive">
              {host} did not finish loading through the tunnel.
            </p>
            <p className="max-w-md text-sm text-muted-foreground">
              Some sites block being shown inside another page. Try reloading,
              or open it in a new tab.
            </p>
            <div className="flex gap-3">
              <button
                onClick={reload}
                className="rounded-md bg-primary px-5 py-2 text-xs font-bold uppercase tracking-widest text-primary-foreground"
              >
                Retry
              </button>
              <a
                href={current}
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-border px-5 py-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-neon-cyan"
              >
                Open in new tab
              </a>
              <button
                onClick={() => setCurrent(null)}
                className="rounded-md border border-border px-5 py-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-neon-cyan"
              >
                Home
              </button>
            </div>
          </div>
        ) : (
          <iframe
            key={`${current}-${reloadKey}`}
            src={`/api/public/proxy?url=${encodeURIComponent(current)}`}
            title={`Proxied view of ${current}`}
            className="w-full flex-1 bg-background"
            onLoad={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setFailed(true);
            }}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        )}
      </div>
    );
  }


  /* ---------------- Dashboard ---------------- */
  const statusColor =
    status === "on"
      ? "text-green-400"
      : status === "connecting"
        ? "text-neon-cyan"
        : "text-muted-foreground";

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-background font-display">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-neon-cyan/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/4 h-[400px] w-[400px] rounded-full bg-neon-fuchsia/10 blur-[100px]" />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12">
        {/* Header */}
        <div className="flex flex-col items-center gap-2">
          <h1 className="bg-gradient-to-b from-foreground to-muted-foreground bg-clip-text text-5xl font-bold uppercase tracking-[0.2em] text-transparent drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
            Nebula VPN
          </h1>
          <p className="text-[10px] font-semibold uppercase tracking-[0.5em] text-neon-cyan opacity-80">
            Encrypted Gaming Tunnel
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          {/* VPN control panel */}
          <div className="flex flex-col gap-4 rounded-xl border border-border bg-card/70 p-5 backdrop-blur-xl">
            {/* Power button */}
            <button
              onClick={() => (status === "off" ? connect() : disconnect())}
              className="group relative mx-auto mt-2 flex h-40 w-40 items-center justify-center rounded-full"
            >
              <span
                className={`absolute inset-0 rounded-full border-2 transition-all duration-500 ${
                  status === "on"
                    ? "border-green-400 shadow-[0_0_45px_rgba(74,222,128,0.45)]"
                    : status === "connecting"
                      ? "animate-spin border-dashed border-neon-cyan"
                      : "border-border group-hover:border-neon-fuchsia/60"
                }`}
              />
              <span
                className={`absolute inset-4 rounded-full border transition-colors ${
                  status === "on" ? "border-green-400/30" : "border-border/60"
                }`}
              />
              <span className={`flex flex-col items-center gap-2 ${statusColor}`}>
                <ShieldIcon className="h-10 w-10" />
                <span className="font-mono text-xs font-bold uppercase tracking-[0.25em]">
                  {status === "on"
                    ? "Connected"
                    : status === "connecting"
                      ? "Linking"
                      : "Off"}
                </span>
              </span>
            </button>

            <div className="text-center font-mono text-xs text-muted-foreground">
              SESSION {formatTime(uptime)}
            </div>

            {/* Node selector */}
            <div className="relative">
              <button
                onClick={() => setPickerOpen((o) => !o)}
                className="flex w-full items-center justify-between rounded-lg border border-border bg-secondary/40 px-4 py-3 text-left transition-colors hover:border-neon-cyan/50"
              >
                <span className="flex items-center gap-3">
                  <span className="text-xl">{node.flag}</span>
                  <span>
                    <span className="block text-sm font-semibold">
                      {node.city}
                    </span>
                    <span className="block font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                      {node.id}
                    </span>
                  </span>
                </span>
                <span className="font-mono text-xs text-neon-cyan">
                  {node.ping} ms
                </span>
              </button>
              {pickerOpen && (
                <div className="absolute z-20 mt-2 max-h-72 w-full overflow-auto rounded-lg border border-border bg-card p-1 shadow-xl">
                  {NODES.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        setPickerOpen(false);
                        if (status === "off") setNode(n);
                        else connect(n);
                      }}
                      className="flex w-full items-center justify-between rounded px-3 py-2 text-left hover:bg-secondary/60"
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <span>{n.flag}</span>
                        <span>{n.city}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {n.country}
                        </span>
                      </span>
                      <span className="flex items-center gap-3 font-mono text-[10px]">
                        <span className="text-muted-foreground">
                          {n.load}% load
                        </span>
                        <span className="text-neon-cyan">{n.ping} ms</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Toggles */}
            {[
              {
                label: "Kill switch",
                desc: "Block browsing when tunnel is down",
                on: killSwitch,
                set: setKillSwitch,
              },
              {
                label: "Ad & tracker shield",
                desc: "Filter known trackers",
                on: blockAds,
                set: setBlockAds,
              },
            ].map((t) => (
              <button
                key={t.label}
                onClick={() => t.set(!t.on)}
                className="flex items-center justify-between rounded-lg border border-border bg-secondary/30 px-4 py-3 text-left"
              >
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-widest">
                    {t.label}
                  </span>
                  <span className="block text-[10px] text-muted-foreground">
                    {t.desc}
                  </span>
                </span>
                <span
                  className={`relative h-5 w-10 rounded-full transition-colors ${
                    t.on ? "bg-neon-cyan/70" : "bg-muted"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-background transition-all ${
                      t.on ? "left-5" : "left-0.5"
                    }`}
                  />
                </span>
              </button>
            ))}
          </div>

          {/* Right column */}
          <div className="flex flex-col gap-6">
            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { k: "Exit IP", v: exitIp, c: "text-neon-cyan" },
                { k: "Ping", v: `${status === "on" ? ping : 0} ms`, c: "text-foreground" },
                { k: "Download", v: `${down} Mb/s`, c: "text-neon-fuchsia" },
                { k: "Trackers blocked", v: String(blocked), c: "text-foreground" },
              ].map((s) => (
                <div
                  key={s.k}
                  className="rounded-lg border border-border bg-card/60 px-4 py-3 backdrop-blur"
                >
                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    {s.k}
                  </div>
                  <div className={`mt-1 font-mono text-sm ${s.c}`}>{s.v}</div>
                </div>
              ))}
            </div>

            {/* Address bar */}
            <form
              className="group relative w-full"
              onSubmit={(e) => {
                e.preventDefault();
                go(input);
              }}
            >
              <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-neon-cyan to-neon-fuchsia opacity-25 blur-md transition duration-500 group-hover:opacity-50" />
              <div className="relative flex items-center overflow-hidden rounded-lg border border-border bg-card/80 backdrop-blur-xl">
                <div className="py-4 pl-5 pr-3 text-neon-cyan">
                  <GlobeIcon />
                </div>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    status === "on"
                      ? "Enter URL — routed through the tunnel..."
                      : "Connect the tunnel to browse..."
                  }
                  className="w-full border-none bg-transparent py-4 font-mono text-lg text-foreground outline-none placeholder:text-muted-foreground/60"
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                />
                <button
                  type="submit"
                  className="bg-foreground px-7 py-4 font-bold uppercase tracking-widest text-background transition-colors duration-300 hover:bg-neon-cyan"
                >
                  Execute
                </button>
              </div>
            </form>

            {error && (
              <p className="font-mono text-sm text-destructive">{error}</p>
            )}

            {/* Tabs */}
            <div className="flex gap-2">
              {(["games", "sites"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`rounded-md border px-4 py-2 text-[11px] font-bold uppercase tracking-widest transition-colors ${
                    tab === t
                      ? "border-neon-cyan/60 bg-neon-cyan/10 text-neon-cyan"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t === "games" ? "🎮 Arcade" : "🌐 Sites"}
                </button>
              ))}
            </div>

            {tab === "games" ? (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {GAMES.map((g) => (
                  <button
                    key={g.url}
                    onClick={() => go(g.url)}
                    className="group flex items-center gap-3 rounded-lg border border-border bg-secondary/40 p-3 text-left transition-all duration-300 hover:border-neon-fuchsia/60 hover:shadow-[0_0_20px_rgba(217,70,239,0.18)]"
                  >
                    <span className="text-2xl">{g.icon}</span>
                    <span>
                      <span className="block text-sm font-semibold">
                        {g.label}
                      </span>
                      <span className="block font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        {g.tag}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {QUICK_LINKS.map((q, i) => (
                  <button
                    key={q.url}
                    onClick={() => go(q.url)}
                    className={`group relative rounded-lg border border-border bg-secondary/40 transition-all duration-300 ${
                      i % 2 === 0
                        ? "hover:border-neon-cyan/50"
                        : "hover:border-neon-fuchsia/50"
                    }`}
                  >
                    <div className="flex flex-col items-center justify-center gap-2 py-5">
                      <div className="flex h-10 w-10 items-center justify-center rounded border border-border bg-background">
                        <span className="text-xl font-bold text-foreground">
                          {q.letter}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                        {q.label}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Tunnel log */}
            <div className="rounded-lg border border-border bg-card/60 p-4 font-mono text-[11px] backdrop-blur">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Tunnel log
              </div>
              {log.length === 0 ? (
                <div className="text-muted-foreground/60">
                  &gt; idle — no active tunnel
                </div>
              ) : (
                log.map((l, i) => (
                  <div
                    key={`${l}-${i}`}
                    className={i === 0 ? "text-neon-cyan" : "text-muted-foreground"}
                  >
                    {l}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
