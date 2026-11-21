// Pure helpers that rewrite proxied pages so links, assets, forms and
// in-page requests keep flowing through /api/public/proxy.

export const PROXY_PATH = "/api/public/proxy";

export function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h === "::1" || h === "0.0.0.0") return true;
  if (h.endsWith(".localhost") || h.endsWith(".internal") || h.endsWith(".local")) return true;
  if (h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80")) {
    if (h.includes(":")) return true;
  }
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

export function proxiedUrl(absolute: string, proxyOrigin: string): string {
  return `${proxyOrigin}${PROXY_PATH}?url=${encodeURIComponent(absolute)}`;
}

const SKIP = /^(data:|blob:|javascript:|mailto:|tel:|about:|#|sms:|intent:)/i;

function decodeEntities(v: string): string {
  return v
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&#x0*27;|&apos;/gi, "'")
    .replace(/&#x0*2f;|&#0*47;/gi, "/");
}

function toProxy(raw: string, base: string, proxyOrigin: string): string | null {
  const value = decodeEntities(raw.trim());
  if (!value || SKIP.test(value)) return null;
  if (value.startsWith(`${proxyOrigin}${PROXY_PATH}`) || value.startsWith(PROXY_PATH)) return null;
  try {
    const abs = new URL(value, base);
    if (abs.protocol !== "http:" && abs.protocol !== "https:") return null;
    return proxiedUrl(abs.toString(), proxyOrigin);
  } catch {
    return null;
  }
}

export function rewriteCss(css: string, base: string, proxyOrigin: string): string {
  return css
    .replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (match, q: string, raw: string) => {
      const p = toProxy(raw, base, proxyOrigin);
      return p ? `url(${q}${p}${q})` : match;
    })
    .replace(/@import\s+(['"])([^'"]+)\1/gi, (match, q: string, raw: string) => {
      const p = toProxy(raw, base, proxyOrigin);
      return p ? `@import ${q}${p}${q}` : match;
    });
}

function rewriteSrcset(value: string, base: string, proxyOrigin: string): string {
  return value
    .split(",")
    .map((part) => {
      const bits = part.trim().split(/\s+/);
      const u = bits.shift();
      if (!u) return part.trim();
      const p = toProxy(u, base, proxyOrigin);
      return [p ?? u, ...bits].join(" ");
    })
    .join(", ");
}

export function rewriteHtml(html: string, pageUrl: string, proxyOrigin: string): string {
  let out = html;

  // Work out the effective base URL, then drop the page's own <base> tags.
  let base = pageUrl;
  const baseTag = out.match(/<base[^>]*href\s*=\s*["']?([^"' >]+)/i);
  if (baseTag?.[1]) {
    try {
      base = new URL(decodeEntities(baseTag[1]), pageUrl).toString();
    } catch {
      /* keep page url */
    }
  }
  out = out.replace(/<base[^>]*>/gi, "");

  // Remove things that block the rewritten page from working.
  out = out.replace(/<meta[^>]+http-equiv\s*=\s*["']?content-security-policy[^>]*>/gi, "");
  out = out.replace(/\sintegrity\s*=\s*("[^"]*"|'[^']*')/gi, "");

  // href / src / action / poster attributes (quoted or unquoted)
  out = out.replace(
    /(\s)(href|src|action|poster|data-src|background)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi,
    (match, ws: string, attr: string, dq?: string, sq?: string, uq?: string) => {
      const raw = dq ?? sq ?? uq ?? "";
      const p = toProxy(raw, base, proxyOrigin);
      if (!p) return match;
      const q = sq !== undefined ? "'" : '"';
      let extra = "";
      if (attr.toLowerCase() === "action") {
        try {
          extra = ` data-nebula-orig=${q}${new URL(decodeEntities(raw.trim()), base).toString()}${q}`;
        } catch {
          extra = "";
        }
      }
      return `${ws}${attr}=${q}${p}${q}${extra}`;
    },
  );

  // srcset / imagesrcset
  out = out.replace(
    /(\s)(srcset|imagesrcset)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
    (match, ws: string, attr: string, dq?: string, sq?: string) => {
      const raw = dq ?? sq ?? "";
      if (!raw.trim()) return match;
      const q = sq !== undefined ? "'" : '"';
      return `${ws}${attr}=${q}${rewriteSrcset(decodeEntities(raw), base, proxyOrigin)}${q}`;
    },
  );

  // Inline <style> blocks and style="" attributes
  out = out.replace(
    /(<style[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_m, open: string, css: string, close: string) =>
      `${open}${rewriteCss(css, base, proxyOrigin)}${close}`,
  );
  out = out.replace(/(\sstyle\s*=\s*")([^"]*url\([^"]*)(")/gi, (_m, a: string, css: string, c: string) =>
    `${a}${rewriteCss(css.replace(/&quot;/g, "'"), base, proxyOrigin)}${c}`,
  );

  // <meta http-equiv="refresh" content="0;url=...">
  out = out.replace(
    /(<meta[^>]+http-equiv\s*=\s*["']?refresh["']?[^>]*content\s*=\s*["']\s*\d+\s*;\s*url\s*=\s*)([^"']+)/gi,
    (match, pre: string, raw: string) => {
      const p = toProxy(raw, base, proxyOrigin);
      return p ? `${pre}${p}` : match;
    },
  );

  // Inject <base> + the runtime helper as the very first thing in <head>.
  const inject = `<base href="${base.replace(/"/g, "&quot;")}"><script>${runtimeScript(base)}</script>`;
  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/<head[^>]*>/i, (m) => `${m}${inject}`);
  } else if (/<html[^>]*>/i.test(out)) {
    out = out.replace(/<html[^>]*>/i, (m) => `${m}<head>${inject}</head>`);
  } else {
    out = `<head>${inject}</head>${out}`;
  }
  return out;
}

// Runs inside every proxied page. Routes dynamic requests, links, forms and
// pop-ups back through the proxy and tells the Nebula browser where it is.
function runtimeScript(base: string): string {
  const BASE = JSON.stringify(base).replace(/</g, "\\u003c");
  return `(function(){
var BASE=${BASE};var O=location.origin;var P=O+${JSON.stringify(PROXY_PATH)}+"?url=";
var SKIP=/^(data:|blob:|javascript:|mailto:|tel:|about:|#)/i;
function abs(u){try{return new URL(String(u),BASE).href}catch(e){return String(u)}}
function prox(u){if(u==null)return u;var s=String(u).trim();if(!s||SKIP.test(s))return u;if(s.indexOf(P)===0||s.indexOf(${JSON.stringify(PROXY_PATH)})===0)return s;var a=abs(s);if(!/^https?:/i.test(a))return u;if(a.indexOf(O+"/")===0&&a.indexOf(O+${JSON.stringify(PROXY_PATH)})!==0){try{var r=new URL(a);a=new URL(r.pathname+r.search+r.hash,BASE).href}catch(e){}}return P+encodeURIComponent(a)}
function unprox(u){try{var x=new URL(u,O);if(x.origin===O&&x.pathname===${JSON.stringify(PROXY_PATH)})return x.searchParams.get("url")||u}catch(e){}return u}
window.__nebula={prox:prox,base:function(){return BASE}};
function report(){try{parent.postMessage({nebula:"nav",url:BASE,title:document.title||""},"*")}catch(e){}}
var of=window.fetch;if(of){window.fetch=function(i,o){try{if(typeof i==="string"||i instanceof URL){i=prox(String(i))}else if(i&&i.url){i=new Request(prox(i.url),i)}}catch(e){}return of.call(this,i,o)}}
var xo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(){var a=Array.prototype.slice.call(arguments);try{a[1]=prox(a[1])}catch(e){}return xo.apply(this,a)};
if(navigator.sendBeacon){var sb=navigator.sendBeacon.bind(navigator);navigator.sendBeacon=function(u,d){try{return sb(prox(u),d)}catch(e){return false}}}
if(window.EventSource){var ES=window.EventSource;window.EventSource=function(u,c){return new ES(prox(u),c)};window.EventSource.prototype=ES.prototype}
if(window.Worker){var W=window.Worker;window.Worker=function(u,o){return new W(prox(u),o)};window.Worker.prototype=W.prototype}
function patch(C,attr){try{var d=Object.getOwnPropertyDescriptor(C.prototype,attr);if(!d||!d.set)return;Object.defineProperty(C.prototype,attr,{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){d.set.call(this,prox(v))}})}catch(e){}}
[[window.HTMLImageElement,"src"],[window.HTMLScriptElement,"src"],[window.HTMLLinkElement,"href"],[window.HTMLIFrameElement,"src"],[window.HTMLSourceElement,"src"],[window.HTMLMediaElement,"src"],[window.HTMLEmbedElement,"src"],[window.HTMLTrackElement,"src"],[window.HTMLInputElement,"src"]].forEach(function(p){if(p[0])patch(p[0],p[1])});
function srcset(v){return String(v).split(",").map(function(x){var b=x.trim().split(/\\s+/);var u=b.shift();return u?[prox(u)].concat(b).join(" "):x}).join(", ")}
try{var ds=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"srcset");if(ds&&ds.set)Object.defineProperty(HTMLImageElement.prototype,"srcset",{configurable:true,get:ds.get,set:function(v){ds.set.call(this,srcset(v))}})}catch(e){}
var sa=Element.prototype.setAttribute;Element.prototype.setAttribute=function(n,v){try{var k=String(n).toLowerCase();var t=this.tagName;if((k==="src"&&t!=="A")||(k==="href"&&(t==="LINK"))||(k==="poster"))v=prox(v);else if(k==="srcset"||k==="imagesrcset")v=srcset(v)}catch(e){}return sa.call(this,n,v)};
["pushState","replaceState"].forEach(function(k){var o=history[k];history[k]=function(s,t,u){var r;try{r=o.call(history,s,t)}catch(e){}if(u!=null){BASE=abs(unprox(u));try{var b=document.querySelector("base");if(b)b.setAttribute("href",BASE)}catch(e){}report()}return r}});
var wo=window.open;window.open=function(u){if(u){try{parent.postMessage({nebula:"open",url:abs(unprox(u))},"*")}catch(e){}return null}return wo.apply(window,arguments)};
window.addEventListener("click",function(e){if(e.defaultPrevented||e.button!==0)return;var a=e.target&&e.target.closest?e.target.closest("a[href]"):null;if(!a)return;var h=a.getAttribute("href")||"";if(!h||SKIP.test(h.trim()))return;var real=abs(unprox(a.href||h));if(!/^https?:/i.test(real))return;e.preventDefault();if(a.target==="_blank"||e.ctrlKey||e.metaKey){try{parent.postMessage({nebula:"open",url:real},"*")}catch(x){}return}location.href=prox(real)});
window.addEventListener("submit",function(e){if(e.defaultPrevented)return;var f=e.target;if(!f||f.tagName!=="FORM")return;var orig=f.getAttribute("data-nebula-orig")||abs(unprox(f.getAttribute("action")||BASE));var m=(f.getAttribute("method")||"get").toLowerCase();if(m==="get"){e.preventDefault();try{var u=new URL(orig,BASE);var fd;try{fd=new FormData(f,e.submitter||undefined)}catch(x){fd=new FormData(f)}var sp=new URLSearchParams();fd.forEach(function(v,k){if(typeof v==="string")sp.append(k,v)});u.search=sp.toString();location.href=prox(u.href)}catch(x){}}else{f.setAttribute("action",prox(orig))}});
document.addEventListener("DOMContentLoaded",report);window.addEventListener("load",report);
try{new MutationObserver(report).observe(document.querySelector("title")||document.documentElement,{childList:true,subtree:false})}catch(e){}
})();`;
}
