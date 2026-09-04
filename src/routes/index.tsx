import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nebula — Gaming Web Proxy Browser" },
      {
        name: "description",
        content:
          "Nebula is a neon gaming-style web proxy browser. Enter any URL and browse it through a secure proxied channel.",
      },
      { property: "og:title", content: "Nebula — Gaming Web Proxy Browser" },
      {
        property: "og:description",
        content:
          "Nebula is a neon gaming-style web proxy browser. Enter any URL and browse it through a secure proxied channel.",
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

function Index() {
  const [input, setInput] = useState("");
  const [current, setCurrent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const go = (raw: string) => {
    const url = normalizeUrl(raw);
    if (!url) {
      setError("Invalid target — enter a valid address, e.g. twitch.tv");
      return;
    }
    setError(null);
    setCurrent(url);
    setInput(url);
    setLoading(true);
  };

  if (current) {
    return (
      <div className="flex h-screen flex-col bg-background font-display text-foreground">
        {/* Browser chrome */}
        <div className="border-b border-border bg-card">
          <div className="flex items-center gap-3 px-4 py-2.5">
            <button
              onClick={() => setCurrent(null)}
              className="rounded-md border border-border px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
            >
              ◈ Nebula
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
                type="submit"
                className="h-9 rounded-md bg-primary px-4 text-xs font-bold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-neon-cyan/80"
              >
                Go
              </button>
            </form>
          </div>
          {loading && (
            <div className="flex items-center gap-2 border-t border-border bg-muted/40 px-4 py-1.5 font-mono text-xs text-neon-cyan">
              <span className="h-2 w-2 animate-pulse rounded-full bg-neon-cyan" />
              Establishing tunnel → {current}
            </div>
          )}
        </div>
        <iframe
          key={current}
          src={`/api/public/proxy?url=${encodeURIComponent(current)}`}
          title={`Proxied view of ${current}`}
          className="w-full flex-1 bg-background"
          onLoad={() => setLoading(false)}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-background font-display">
      {/* Ambient glows */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-neon-cyan/10 blur-[120px]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-y-1/2 translate-x-[-40%] rounded-full bg-neon-fuchsia/10 blur-[100px]" />

      <div className="relative flex w-full max-w-4xl flex-col items-center gap-12 px-6 py-16">
        {/* Logo */}
        <div className="flex flex-col items-center gap-2">
          <h1 className="bg-gradient-to-b from-foreground to-muted-foreground bg-clip-text text-6xl font-bold uppercase tracking-[0.2em] text-transparent drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
            Nebula
          </h1>
          <p className="text-xs font-semibold uppercase tracking-[0.5em] text-neon-cyan opacity-80">
            Secure Access Protocol
          </p>
        </div>

        {/* Address bar */}
        <form
          className="group relative w-full max-w-2xl"
          onSubmit={(e) => {
            e.preventDefault();
            go(input);
          }}
        >
          <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-neon-cyan to-neon-fuchsia opacity-25 blur-md transition duration-500 group-hover:opacity-50" />
          <div className="relative flex items-center overflow-hidden rounded-lg border border-border bg-card/80 backdrop-blur-xl">
            <div className="py-5 pl-6 pr-4 text-neon-cyan">
              <GlobeIcon />
            </div>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter URL to browse anonymously..."
              className="w-full border-none bg-transparent py-5 font-mono text-xl text-foreground outline-none placeholder:text-muted-foreground/60"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
            />
            <button
              type="submit"
              className="bg-foreground px-8 py-5 font-bold uppercase tracking-widest text-background transition-colors duration-300 hover:bg-neon-cyan"
            >
              Execute
            </button>
          </div>

          {/* Status line */}
          <div className="absolute -bottom-8 left-0 right-0 flex justify-between px-2 text-[10px] font-bold uppercase tracking-tighter text-muted-foreground">
            <div className="flex gap-4">
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
                System Online
              </span>
              <span className="text-neon-cyan/50">Node: US-EAST-01</span>
            </div>
            <span className="text-neon-fuchsia/50">
              Encrypted Channel: 256-bit AES
            </span>
          </div>
        </form>

        {error && (
          <p className="-mt-6 font-mono text-sm text-destructive">{error}</p>
        )}

        {/* Quick tiles */}
        <div className="mt-4 grid w-full grid-cols-2 gap-4 md:grid-cols-4">
          {QUICK_LINKS.map((q, i) => (
            <button
              key={q.url}
              onClick={() => go(q.url)}
              className={`group relative rounded-lg border border-border bg-secondary/40 p-1 transition-all duration-300 ${
                i % 2 === 0
                  ? "hover:border-neon-cyan/50"
                  : "hover:border-neon-fuchsia/50"
              }`}
            >
              <div className="flex flex-col items-center justify-center gap-3 py-6">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded border border-border bg-background transition-shadow ${
                    i % 2 === 0
                      ? "group-hover:shadow-[0_0_15px_rgba(34,211,238,0.25)]"
                      : "group-hover:shadow-[0_0_15px_rgba(217,70,239,0.25)]"
                  }`}
                >
                  <span className="text-2xl font-bold text-foreground">
                    {q.letter}
                  </span>
                </div>
                <span
                  className={`text-xs font-semibold uppercase tracking-widest text-muted-foreground ${
                    i % 2 === 0
                      ? "group-hover:text-neon-cyan"
                      : "group-hover:text-neon-fuchsia"
                  }`}
                >
                  {q.label}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Corner accents */}
        <div className="pointer-events-none absolute left-4 top-4 h-24 w-24 border-l-2 border-t-2 border-border" />
        <div className="pointer-events-none absolute right-4 top-4 h-24 w-24 border-r-2 border-t-2 border-border text-right">
          <div className="mr-2 mt-2 font-mono text-[10px] text-muted-foreground">
            SECURE_OS v4.0.2
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-4 left-4 h-24 w-24 border-b-2 border-l-2 border-border">
          <div className="ml-2 mt-16 font-mono text-[10px] text-muted-foreground">
            LATENCY: 12MS
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-4 right-4 h-24 w-24 border-b-2 border-r-2 border-border" />
      </div>
    </div>
  );
}
