import { createFileRoute } from "@tanstack/react-router";
import { isPrivateHost, proxiedUrl, rewriteCss, rewriteHtml } from "@/lib/proxy-rewrite";

const STRIP_RESPONSE = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "content-encoding",
  "content-length",
  "content-security-policy",
  "content-security-policy-report-only",
  "x-frame-options",
  "strict-transport-security",
  "cross-origin-opener-policy",
  "cross-origin-embedder-policy",
  "cross-origin-resource-policy",
  "permissions-policy",
  "report-to",
  "nel",
  "link",
  "set-cookie",
  "alt-svc",
  "location",
]);

function errorPage(title: string, detail: string, target: string | null, status: number) {
  const safe = (s: string) => s.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${safe(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0d14;color:#e8ecf5;font:16px/1.5 system-ui,sans-serif}
.c{max-width:30rem;text-align:center;padding:2rem}h1{font-size:1.4rem;margin:.5rem 0}p{color:#8b93a7}
.b{font-size:3rem}a{display:inline-block;margin-top:1rem;padding:.6rem 1.2rem;border-radius:.5rem;background:#38d9f5;color:#0b0d14;text-decoration:none;font-weight:700}</style></head>
<body><div class="c"><div class="b">🛰️</div><h1>${safe(title)}</h1><p>${safe(detail)}</p>${
    target ? `<p style="font-family:monospace;font-size:12px;word-break:break-all">${safe(target)}</p>` : ""
  }<a href="javascript:location.reload()">Try again</a></div>
<script>try{parent.postMessage({nebula:"error",url:${JSON.stringify(target ?? "")}},"*")}catch(e){}</script></body></html>`;
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8" } });
}

async function handleProxy(request: Request): Promise<Response> {
  const reqUrl = new URL(request.url);
  const target = reqUrl.searchParams.get("url");
  const proxyOrigin = reqUrl.origin;

  if (!target) return errorPage("No address given", "Type a website into the Nebula address bar.", null, 400);

  let targetUrl: URL;
  try {
    targetUrl = new URL(target);
  } catch {
    return errorPage("That address looks wrong", "Check the spelling and try again.", target, 400);
  }
  if (targetUrl.protocol !== "http:" && targetUrl.protocol !== "https:") {
    return errorPage("Unsupported address", "Only normal web addresses (http/https) work.", target, 400);
  }
  if (isPrivateHost(targetUrl.hostname)) {
    return errorPage("Blocked address", "Private network addresses can't be opened.", target, 403);
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  const fwd: Record<string, string> = {
    "user-agent":
      request.headers.get("user-agent") ??
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    accept:
      request.headers.get("accept") ??
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "accept-language": request.headers.get("accept-language") ?? "en-US,en;q=0.9",
    referer: `${targetUrl.origin}/`,
  };
  const ct = request.headers.get("content-type");
  if (ct) fwd["content-type"] = ct;
  if (hasBody) fwd["origin"] = targetUrl.origin;
  const range = request.headers.get("range");
  if (range) fwd["range"] = range;

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl.toString(), {
      method,
      headers: fwd,
      body: hasBody ? await request.arrayBuffer() : null,
      redirect: "follow",
    });
  } catch {
    return errorPage(
      "Couldn't reach that site",
      "The site didn't answer. It may be down, or it blocks proxies.",
      target,
      502,
    );
  }

  const headers = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!STRIP_RESPONSE.has(key.toLowerCase())) headers.set(key, value);
  });
  headers.set("access-control-allow-origin", "*");

  const finalUrl = upstream.url || targetUrl.toString();
  const contentType = (upstream.headers.get("content-type") ?? "").toLowerCase();

  if (contentType.includes("text/html") || contentType.includes("application/xhtml")) {
    const html = await upstream.text();
    headers.set("content-type", "text/html; charset=utf-8");
    headers.set("cache-control", "no-store");
    return new Response(rewriteHtml(html, finalUrl, proxyOrigin), { status: upstream.status, headers });
  }

  if (contentType.includes("text/css")) {
    const css = await upstream.text();
    headers.set("content-type", "text/css; charset=utf-8");
    headers.set("cache-control", "public, max-age=3600");
    return new Response(rewriteCss(css, finalUrl, proxyOrigin), { status: upstream.status, headers });
  }

  // Keep redirects that slipped through pointing back at the proxy.
  const loc = upstream.headers.get("location");
  if (loc && upstream.status >= 300 && upstream.status < 400) {
    headers.set("location", proxiedUrl(new URL(loc, finalUrl).toString(), proxyOrigin));
  }

  if (!headers.has("cache-control")) headers.set("cache-control", "public, max-age=3600");
  return new Response(upstream.body, { status: upstream.status, headers });
}

export const Route = createFileRoute("/api/public/proxy")({
  server: {
    handlers: {
      GET: async ({ request }) => handleProxy(request),
      POST: async ({ request }) => handleProxy(request),
      PUT: async ({ request }) => handleProxy(request),
      PATCH: async ({ request }) => handleProxy(request),
      DELETE: async ({ request }) => handleProxy(request),
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: {
            "access-control-allow-origin": "*",
            "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
            "access-control-allow-headers": "*",
          },
        }),
    },
  },
});
