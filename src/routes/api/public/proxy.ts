import { createFileRoute } from "@tanstack/react-router";

const HOP_BY_HOP = new Set([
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
  "frame-ancestors",
]);

function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h === "::1" || h === "[::1]") return true;
  if (h.endsWith(".localhost") || h.endsWith(".internal")) return true;
  // IPv4 private/loopback/link-local ranges
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

function proxiedUrl(absolute: string, proxyOrigin: string): string {
  return `${proxyOrigin}/api/public/proxy?url=${encodeURIComponent(absolute)}`;
}

function rewriteHtml(html: string, baseUrl: string, proxyOrigin: string): string {
  let out = html;

  // Ensure relative URLs resolve against the target site
  if (/<base[\s>]/i.test(out)) {
    out = out.replace(/<base[^>]*>/i, `<base href="${baseUrl}">`);
  } else if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/<head[^>]*>/i, (m) => `${m}<base href="${baseUrl}">`);
  } else {
    out = `<head><base href="${baseUrl}"></head>` + out;
  }

  const skip = /^(data:|blob:|javascript:|mailto:|tel:|about:|#)/i;

  // Rewrite every href/src/action through the proxy, fully resolved + encoded
  out = out.replace(
    /\s(href|src|action|poster)\s*=\s*("([^"]*)"|'([^']*)')/gi,
    (match, attr: string, _quoted: string, dq?: string, sq?: string) => {
      const raw = (dq ?? sq ?? "").trim();
      if (!raw || skip.test(raw)) return match;
      try {
        const abs = new URL(raw, baseUrl).toString();
        return ` ${attr}="${proxiedUrl(abs, proxyOrigin)}"`;
      } catch {
        return match;
      }
    },
  );

  // srcset: comma separated "url descriptor" pairs
  out = out.replace(
    /\ssrcset\s*=\s*("([^"]*)"|'([^']*)')/gi,
    (match, _q: string, dq?: string, sq?: string) => {
      const raw = dq ?? sq ?? "";
      if (!raw.trim()) return match;
      try {
        const parts = raw.split(",").map((part) => {
          const bits = part.trim().split(/\s+/);
          const u = bits.shift();
          if (!u || skip.test(u)) return part.trim();
          const abs = new URL(u, baseUrl).toString();
          return [proxiedUrl(abs, proxyOrigin), ...bits].join(" ");
        });
        return ` srcset="${parts.join(", ")}"`;
      } catch {
        return match;
      }
    },
  );

  return out;
}


async function handleProxy(request: Request): Promise<Response> {
  const reqUrl = new URL(request.url);
  const target = reqUrl.searchParams.get("url");
  const proxyOrigin = reqUrl.origin;

  if (!target) {
    return new Response("Missing ?url= parameter", { status: 400 });
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(target);
  } catch {
    return new Response("Invalid URL", { status: 400 });
  }

  if (targetUrl.protocol !== "http:" && targetUrl.protocol !== "https:") {
    return new Response("Only http(s) URLs are allowed", { status: 400 });
  }
  if (isPrivateHost(targetUrl.hostname)) {
    return new Response("This address is not allowed", { status: 403 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl.toString(), {
      method: request.method === "POST" ? "POST" : "GET",
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "accept-language": "en-US,en;q=0.9",
      },
      body: request.method === "POST" ? await request.text() : null,
      redirect: "follow",
    });
  } catch {
    return new Response("Could not reach that site", { status: 502 });
  }

  const headers = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) headers.set(key, value);
  });

  const contentType = upstream.headers.get("content-type") ?? "";
  if (contentType.includes("text/html")) {
    const html = await upstream.text();
    const finalUrl = upstream.url || targetUrl.toString();
    const rewritten = rewriteHtml(html, finalUrl, proxyOrigin);
    headers.set("content-type", "text/html; charset=utf-8");
    headers.delete("content-length");
    return new Response(rewritten, { status: upstream.status, headers });
  }

  if (contentType.includes("text/css")) {
    const css = await upstream.text();
    const finalUrl = upstream.url || targetUrl.toString();
    const rewritten = css.replace(
      /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi,
      (match, q: string, raw: string) => {
        if (!raw || /^(data:|blob:|#)/i.test(raw)) return match;
        try {
          const abs = new URL(raw, finalUrl).toString();
          return `url(${q}${proxiedUrl(abs, proxyOrigin)}${q})`;
        } catch {
          return match;
        }
      },
    );
    headers.set("content-type", "text/css; charset=utf-8");
    headers.set("cache-control", "public, max-age=3600");
    headers.delete("content-length");
    return new Response(rewritten, { status: upstream.status, headers });
  }

  // Static assets (images, js, fonts) can be cached to speed up browsing
  headers.set("cache-control", "public, max-age=3600");
  return new Response(upstream.body, { status: upstream.status, headers });
}


export const Route = createFileRoute("/api/public/proxy")({
  server: {
    handlers: {
      GET: async ({ request }) => handleProxy(request),
      POST: async ({ request }) => handleProxy(request),
    },
  },
});
