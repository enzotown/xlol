import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Prism — Web Proxy" },
      {
        name: "description",
        content:
          "Browse any website through Prism, a fast and simple web proxy. Enter a URL and view the site securely inside the app.",
      },
      { property: "og:title", content: "Prism — Web Proxy" },
      {
        property: "og:description",
        content:
          "Browse any website through Prism, a fast and simple web proxy.",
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
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withScheme);
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

const QUICK_LINKS = [
  { label: "Wikipedia", url: "https://www.wikipedia.org" },
  { label: "Example", url: "https://example.com" },
  { label: "Hacker News", url: "https://news.ycombinator.com" },
  { label: "DuckDuckGo", url: "https://duckduckgo.com" },
];

function Index() {
  const [input, setInput] = useState("");
  const [current, setCurrent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const go = (raw: string) => {
    const url = normalizeUrl(raw);
    if (!url) {
      setError("Enter a valid address, e.g. example.com");
      return;
    }
    setError(null);
    setCurrent(url);
    setInput(url);
    setLoading(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Top bar */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground">
              ◈
            </div>
            <span className="hidden text-lg font-semibold tracking-tight sm:block">
              Prism
            </span>
          </div>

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
              placeholder="Enter a URL — example.com"
              className="h-10 flex-1 rounded-lg border border-input bg-background px-4 text-sm outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
            />
            <button
              type="submit"
              className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Go
            </button>
          </form>
        </div>
      </header>

      {/* Content */}
      <main className="flex flex-1 flex-col">
        {!current ? (
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Browse the web through a proxy
            </h1>
            <p className="mt-4 max-w-md text-muted-foreground">
              Type any address above and Prism fetches the page through its
              server, displaying it right here.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {QUICK_LINKS.map((q) => (
                <button
                  key={q.url}
                  onClick={() => go(q.url)}
                  className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  {q.label}
                </button>
              ))}
            </div>
            {error && (
              <p className="mt-6 text-sm text-destructive">{error}</p>
            )}
          </div>
        ) : (
          <div className="relative flex flex-1 flex-col">
            {loading && (
              <div className="flex items-center gap-2 border-b border-border bg-muted px-4 py-2 text-sm text-muted-foreground">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
                Loading {current} …
              </div>
            )}
            <iframe
              ref={frameRef}
              key={current}
              src={`/api/public/proxy?url=${encodeURIComponent(current)}`}
              title={`Proxied view of ${current}`}
              className="w-full flex-1 bg-background"
              onLoad={() => setLoading(false)}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            />
          </div>
        )}
      </main>

      {!current && (
        <footer className="border-t border-border py-4 text-center text-xs text-muted-foreground">
          Prism fetches pages on your behalf. Some sites may block proxying.
        </footer>
      )}
    </div>
  );
}
