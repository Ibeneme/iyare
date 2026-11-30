/**
 * Builds the HTML for the sandboxed preview <iframe> (sandbox="allow-scripts", no same-origin):
 * the user's page plus a tiny bridge that forwards console output and errors to the sandbox
 * page with postMessage, tagged with a per-run token.
 */

export interface ConsoleEntry {
  level: "log" | "info" | "warn" | "error" | "debug" | "result";
  text: string;
  at: number;
}

/** Script injected first in every preview: console + error forwarding. */
export const bridgeScript = (token: string) => `
(function () {
  var TOKEN = ${JSON.stringify(token)};
  function fmt(v, depth) {
    depth = depth || 0;
    try {
      if (v === undefined) return "undefined";
      if (v === null) return "null";
      if (typeof v === "string") return depth ? JSON.stringify(v) : v;
      if (typeof v === "function") return "ƒ " + (v.name || "anonymous") + "()";
      if (typeof v === "symbol" || typeof v === "bigint") return String(v);
      if (v instanceof Error) return (v.name || "Error") + ": " + v.message;
      if (typeof Node !== "undefined" && v instanceof Node) return "<" + (v.nodeName || "node").toLowerCase() + ">";
      if (typeof v !== "object") return String(v);
      if (depth > 2) return Array.isArray(v) ? "[…]" : "{…}";
      if (Array.isArray(v)) return "[" + v.slice(0, 50).map(function (x) { return fmt(x, depth + 1); }).join(", ") + (v.length > 50 ? ", …" : "") + "]";
      var keys = Object.keys(v).slice(0, 30);
      return "{" + keys.map(function (k) { return k + ": " + fmt(v[k], depth + 1); }).join(", ") + (Object.keys(v).length > 30 ? ", …" : "") + "}";
    } catch (e) { return "[unprintable]"; }
  }
  function send(level, args) {
    try {
      var text = Array.prototype.map.call(args, function (a) { return fmt(a, 0); }).join(" ");
      if (text.length > 4000) text = text.slice(0, 4000) + "…";
      parent.postMessage({ __sbx: TOKEN, type: "console", level: level, text: text }, "*");
    } catch (e) {}
  }
  ["log", "info", "warn", "error", "debug"].forEach(function (level) {
    var orig = console[level];
    console[level] = function () { send(level, arguments); try { orig && orig.apply(console, arguments); } catch (e) {} };
  });
  window.addEventListener("error", function (e) {
    send("error", [(e.message || "Error") + (e.lineno ? " (line " + e.lineno + ")" : "")]);
  });
  window.addEventListener("unhandledrejection", function (e) {
    send("error", ["Unhandled promise rejection: " + fmt(e.reason, 1)]);
  });
  window.alert = function (m) { send("info", ["alert: " + fmt(m, 1)]); };
  window.confirm = function (m) { send("info", ["confirm: " + fmt(m, 1) + " → true"]); return true; };
  window.prompt = function (m) { send("info", ["prompt: " + fmt(m, 1) + " → null"]); return null; };
  window.__sbxSend = send;
})();
`;

/** Stops "</script>" inside user code from closing our script tag early. */
export const safeScript = (code: string) => code.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");

export const buildWebDocument = (files: { html: string; css: string; js: string }, token: string) => {
  const head = `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><script>${bridgeScript(token)}</script><style>${files.css.replace(/<\/style/gi, "<\\/style")}</style>`;
  const script = `<script>\ntry {\n${safeScript(files.js)}\n} catch (e) { console.error(e && e.stack ? e.stack.split("\\n").slice(0, 3).join("\\n") : e); }\n</script>`;
  const html = files.html;
  if (/<html[\s>]/i.test(html)) {
    let doc = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + head) : html.replace(/<html[^>]*>/i, (m) => `${m}<head>${head}</head>`);
    doc = /<\/body>/i.test(doc) ? doc.replace(/<\/body>/i, `${script}</body>`) : doc + script;
    return doc;
  }
  return `<!doctype html><html><head>${head}</head><body>${html}${script}</body></html>`;
};

export const newToken = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
