import axios from "axios";
import { BASE_URL } from "../../lib/baseUrl";

/**
 * Share links. Small sandboxes are packed into the URL itself (`/sandbox?s=…`, compressed when
 * the browser supports it), so nothing is stored. Bigger ones are saved on the server and get a
 * short link (`/sandbox/<id>`).
 */
export type SandboxMode = "web" | "python" | "rust" | "rn";

export interface SharedState {
  v: 1;
  mode: SandboxMode;
  /** web: html/css/js; python/rust/rn: code */
  files: Record<string, string>;
  /** rn only */
  lang?: "tsx" | "jsx";
  /** web: desktop | tablet | mobile; rn: ios | android */
  view?: string;
}

const MAX_URL_PAYLOAD = 6000;

const b64url = (bytes: Uint8Array) => {
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

const pipe = async (bytes: Uint8Array, stream: CompressionStream | DecompressionStream) =>
  // (BlobPart cast: newer TS lib typings make Uint8Array generic over its buffer.)
  new Uint8Array(await new Response(new Blob([bytes as unknown as BlobPart]).stream().pipeThrough(stream)).arrayBuffer());

/** "z…" = deflate-compressed JSON, "j…" = plain JSON (older browsers). */
export const encodeState = async (state: SharedState): Promise<string> => {
  const raw = new TextEncoder().encode(JSON.stringify(state));
  if (typeof CompressionStream !== "undefined") {
    try {
      return "z" + b64url(await pipe(raw, new CompressionStream("deflate-raw")));
    } catch {
      /* fall through */
    }
  }
  return "j" + b64url(raw);
};

const MODES: SandboxMode[] = ["web", "python", "rust", "rn"];

/** Checks a decoded state really is one of ours before using it. */
export const validState = (s: any): s is SharedState =>
  Boolean(
    s &&
      s.v === 1 &&
      MODES.includes(s.mode) &&
      s.files &&
      typeof s.files === "object" &&
      Object.values(s.files).every((x) => typeof x === "string" && x.length <= 200_000),
  );

export const decodeState = async (param: string): Promise<SharedState | null> => {
  try {
    const kind = param[0];
    let bytes = fromB64url(param.slice(1));
    if (kind === "z") bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    else if (kind !== "j") return null;
    const s = JSON.parse(new TextDecoder().decode(bytes));
    return validState(s) ? s : null;
  } catch {
    return null;
  }
};

/** Saves a sandbox on the server; returns its id. */
export const saveSnippet = async (state: SharedState): Promise<string> =>
  (await axios.post(`${BASE_URL}/api/sandbox/snippets`, { state }, { headers: { "X-Requested-With": "XMLHttpRequest" } })).data.data.id;

export const loadSnippet = async (id: string): Promise<SharedState | null> => {
  const { data } = await axios.get(`${BASE_URL}/api/sandbox/snippets/${encodeURIComponent(id)}`);
  const s = data?.data?.state;
  return validState(s) ? s : null;
};

/**
 * Builds a link for the state. `preview` opens straight into the full-screen output view.
 * Uses the URL when it's short enough, otherwise saves a server snippet.
 */
export const buildShareUrl = async (state: SharedState, opts: { preview?: boolean } = {}): Promise<string> => {
  const origin = window.location.origin;
  const enc = await encodeState(state);
  const suffix = opts.preview ? "view=preview" : "";
  if (enc.length <= MAX_URL_PAYLOAD) return `${origin}/sandbox?s=${enc}${suffix ? `&${suffix}` : ""}`;
  const id = await saveSnippet(state);
  return `${origin}/sandbox/${id}${suffix ? `?${suffix}` : ""}`;
};

export const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / insecure contexts.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
};
