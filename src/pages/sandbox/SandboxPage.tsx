import "../../components/sandbox/sandbox.css";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Eraser,
  ExternalLink,
  Eye,
  FlaskConical,
  Laptop,
  Link2,
  Loader2,
  Monitor,
  Pencil,
  Play,
  RotateCcw,
  Share2,
  Smartphone,
  Square,
  Tablet,
  Terminal,
  X,
} from "lucide-react";
import CodeEditor from "../../components/sandbox/CodeEditor";
import axiosInstance from "../../lib/axiosInstance";
import { hasSessionHint } from "../../lib/authSession";
import { trackFeature } from "../../lib/analytics";
import type { EditorLang } from "../../components/sandbox/highlight";
import {
  PYTHON_TEMPLATE,
  RN_TEMPLATE_JS,
  RN_TEMPLATE_TS,
  RUST_TEMPLATE,
  WEB_TEMPLATE,
} from "../../components/sandbox/templates";
import {
  buildWebDocument,
  newToken,
  type ConsoleEntry,
} from "../../components/sandbox/runners/webRunner";
import {
  buildRnDocument,
  type RnPlatform,
} from "../../components/sandbox/runners/rnRunner";
import {
  PY_RUN_LIMIT_MS,
  runPython,
  stopPython,
  type PyEvent,
} from "../../components/sandbox/runners/pythonRunner";
import {
  RUST_CODE_LIMIT,
  runRust,
} from "../../components/sandbox/runners/rustRunner";
import {
  buildShareUrl,
  copyText,
  decodeState,
  loadSnippet,
  type SandboxMode,
  type SharedState,
} from "../../components/sandbox/share";
import { PATHS } from "../../routes/paths";

/**
 * /sandbox — Code Sandbox (Beta): a hands-on coding tutorial & practice space for students.
 * Theme-aware card layout supporting Light, Dim, and Dark modes + custom accent colors.
 */

type WebFile = "html" | "css" | "js";
type WebDevice = "desktop" | "tablet" | "mobile";
type OutLine = { kind: "out" | "err" | "info" | "result" | "ok"; text: string };
type RunState = {
  phase: "idle" | "loading" | "running" | "done" | "error";
  note?: string;
};

const MODES: { id: SandboxMode; label: string; short: string }[] = [
  { id: "web", label: "Web (HTML/CSS/JS)", short: "Web" },
  { id: "rn", label: "Mobile app (React Native)", short: "React Native" },
  { id: "python", label: "Python", short: "Python" },
  { id: "rust", label: "Rust", short: "Rust" },
];

const DEVICES: Record<
  WebDevice,
  { w: number | null; h: number | null; label: string; icon: React.ElementType }
> = {
  desktop: { w: null, h: null, label: "Desktop", icon: Monitor },
  tablet: { w: 768, h: 1024, label: "Tablet", icon: Tablet },
  mobile: { w: 390, h: 844, label: "Mobile", icon: Smartphone },
};

const DRAFT_KEY = "yare:sandbox:draft:v1";
const BANNER_KEY = "yare:sandbox:intro-v2";

interface Draft {
  mode: SandboxMode;
  web: Record<WebFile, string>;
  python: string;
  rust: string;
  rn: { lang: "tsx" | "jsx"; code: string };
  device: WebDevice;
  platform: RnPlatform;
}

const freshDraft = (): Draft => ({
  mode: "web",
  web: { ...WEB_TEMPLATE },
  python: PYTHON_TEMPLATE,
  rust: RUST_TEMPLATE,
  rn: { lang: "tsx", code: RN_TEMPLATE_TS },
  device: "desktop",
  platform: "ios",
});

const loadDraft = (): Draft => {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    if (d && d.web && typeof d.python === "string")
      return { ...freshDraft(), ...d };
  } catch {
    /* ignore */
  }
  return freshDraft();
};

const useFit = (w: number | null, h: number | null, remountKey: string) => {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el || !w || !h) return setScale(1);
    const fit = () => {
      const pad = 32;
      setScale(
        Math.min(1, (el.clientWidth - pad) / w, (el.clientHeight - pad) / h),
      );
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h, remountKey]);
  return { ref, scale };
};

const PhoneChrome: React.FC<{
  platform: RnPlatform;
  children: React.ReactNode;
}> = ({ platform, children }) => {
  const time = new Date()
    .toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    .replace(/\s?[AP]M$/i, "");
  return (
    <div className={`sbx-phone sbx-phone--${platform}`}>
      <div className="sbx-phone__screen">
        <div className="sbx-phone__status" aria-hidden="true">
          <span className="sbx-phone__time">{time}</span>
          {platform === "ios" ? (
            <span className="sbx-phone__island" />
          ) : (
            <span className="sbx-phone__punch" />
          )}
          <span className="sbx-phone__icons">
            <span className="sbx-sig" />
            <span className="sbx-wifi" />
            <span className="sbx-batt" />
          </span>
        </div>
        <div className="sbx-phone__app">{children}</div>
        {platform === "ios" ? (
          <div className="sbx-phone__home" aria-hidden="true" />
        ) : (
          <div className="sbx-phone__nav" aria-hidden="true">
            <span>◀</span>
            <span>●</span>
            <span>■</span>
          </div>
        )}
      </div>
    </div>
  );
};

const ConsolePanel: React.FC<{
  entries: ConsoleEntry[];
  onClear: () => void;
  open: boolean;
  onToggle: () => void;
}> = ({ entries, onClear, open, onToggle }) => {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: "nearest" });
  }, [entries.length, open]);
  const errors = entries.filter((e) => e.level === "error").length;
  return (
    <div className={`sbx-console ${open ? "sbx-console--open" : ""}`}>
      <div className="sbx-console__bar">
        <button
          type="button"
          onClick={onToggle}
          className="sbx-console__toggle"
          aria-expanded={open}
        >
          <Terminal className="w-3.5 h-3.5" /> Console
          {entries.length > 0 && (
            <span className="sbx-count">{entries.length}</span>
          )}
          {errors > 0 && (
            <span className="sbx-count sbx-count--err">
              {errors} error{errors > 1 ? "s" : ""}
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${open ? "" : "-rotate-90"}`}
          />
        </button>
        {open && entries.length > 0 && (
          <button
            type="button"
            className="sbx-iconbtn"
            onClick={onClear}
            title="Clear console"
            aria-label="Clear console"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {open && (
        <div className="sbx-console__body" role="log" aria-live="polite">
          {entries.length === 0 ? (
            <p className="sbx-console__empty">
              console.log output and errors show here.
            </p>
          ) : (
            entries.map((e, i) => (
              <div key={i} className={`sbx-line sbx-line--${e.level}`}>
                {e.text}
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>
      )}
    </div>
  );
};

export default function SandboxPage() {
  const { id: snippetId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const params = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );

  const [draft, setDraft] = useState<Draft>(loadDraft);
  const [webFile, setWebFile] = useState<WebFile>("html");
  const [autoRun, setAutoRun] = useState(true);
  const [previewOnly, setPreviewOnly] = useState(
    params.get("view") === "preview",
  );
  const [mobileTab, setMobileTab] = useState<"editor" | "output">("editor");
  const [shared, setShared] = useState<
    "none" | "loading" | "loaded" | "missing"
  >(params.get("s") || snippetId ? "loading" : "none");
  const [needsRun, setNeedsRun] = useState(false);
  const [betaNote, setBetaNote] = useState(() => {
    try {
      return localStorage.getItem(BANNER_KEY) !== "hidden";
    } catch {
      return true;
    }
  });

  // Preview (web / rn)
  const [doc, setDoc] = useState("");
  const [runId, setRunId] = useState(0);
  const tokenRef = useRef("");
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [consoleOpen, setConsoleOpen] = useState(true);

  // Terminal (python / rust)
  const [out, setOut] = useState<OutLine[]>([]);
  const [run, setRun] = useState<RunState>({ phase: "idle" });
  const rustAbort = useRef<AbortController | null>(null);

  // Share
  const [shareOpen, setShareOpen] = useState(false);
  const [shareMsg, setShareMsg] = useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);
  const [sharing, setSharing] = useState(false);

  // Split pane
  const [ratio, setRatio] = useState(0.5);
  const splitRef = useRef<HTMLDivElement>(null);
  const dirty = useRef(false);

  const mode = draft.mode;
  const signedIn = hasSessionHint();

  const toggleBanner = (show: boolean) => {
    setBetaNote(show);
    try {
      localStorage.setItem(BANNER_KEY, show ? "shown" : "hidden");
    } catch {
      /* ignore */
    }
  };

  // Restore from share link
  useEffect(() => {
    const s = params.get("s");
    if (!s && !snippetId) return;
    let cancelled = false;
    (async () => {
      const state: SharedState | null = s
        ? await decodeState(s)
        : await loadSnippet(snippetId!).catch(() => null);
      if (cancelled) return;
      if (!state) return setShared("missing");
      setDraft((d) => {
        const next = { ...d, mode: state.mode };
        if (state.mode === "web")
          next.web = {
            html: state.files.html || "",
            css: state.files.css || "",
            js: state.files.js || "",
          };
        if (state.mode === "python") next.python = state.files.code || "";
        if (state.mode === "rust") next.rust = state.files.code || "";
        if (state.mode === "rn")
          next.rn = {
            lang: state.lang === "jsx" ? "jsx" : "tsx",
            code: state.files.code || "",
          };
        if (state.view && state.mode === "web" && state.view in DEVICES)
          next.device = state.view as WebDevice;
        if (
          state.view &&
          state.mode === "rn" &&
          (state.view === "ios" || state.view === "android")
        )
          next.platform = state.view;
        return next;
      });
      setShared("loaded");
      setNeedsRun(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snippetId]);

  // Save draft locally
  useEffect(() => {
    if (shared !== "none" && !dirty.current) return;
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } catch {
        /* ignore */
      }
    }, 500);
    return () => window.clearTimeout(t);
  }, [draft, shared]);

  // Console messages from iframe
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data;
      if (
        !d ||
        d.__sbx !== tokenRef.current ||
        e.source !== frameRef.current?.contentWindow
      )
        return;
      if (d.type === "console") {
        setConsoleEntries((list) => [
          ...list.slice(-499),
          { level: d.level, text: String(d.text), at: Date.now() },
        ]);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  const runPreview = useCallback(() => {
    const token = newToken();
    tokenRef.current = token;
    setConsoleEntries([]);
    setNeedsRun(false);
    setDoc(
      mode === "web"
        ? buildWebDocument(draft.web, token)
        : buildRnDocument(draft.rn.code, draft.rn.lang, draft.platform, token),
    );
    setRunId((n) => n + 1);
  }, [mode, draft.web, draft.rn, draft.platform]);

  const runTerminal = useCallback(async () => {
    setNeedsRun(false);
    if (mode === "python") {
      setOut([]);
      setRun({ phase: "loading", note: "Starting Python…" });
      const started = performance.now();
      let failed = false;
      await runPython(draft.python, (ev: PyEvent) => {
        if (ev.type === "status") setRun({ phase: "loading", note: ev.text });
        else if (ev.type === "started")
          setRun({ phase: "running", note: "Running…" });
        else if (ev.type === "stdout")
          setOut((o) => [...o, { kind: "out", text: ev.text }]);
        else if (ev.type === "stderr")
          setOut((o) => [...o, { kind: "err", text: ev.text }]);
        else if (ev.type === "result" && ev.repr !== null)
          setOut((o) => [...o, { kind: "result", text: ev.repr! }]);
        else if (ev.type === "error") {
          failed = true;
          setOut((o) => [...o, { kind: "err", text: ev.text }]);
        } else if (ev.type === "timeout") {
          failed = true;
          setOut((o) => [
            ...o,
            {
              kind: "err",
              text: `Stopped: the program ran longer than ${Math.round(ev.ms / 1000)} seconds.`,
            },
          ]);
        }
      });
      const ms = Math.round(performance.now() - started);
      setRun(
        failed
          ? { phase: "error", note: "Finished with an error" }
          : {
              phase: "done",
              note: `Finished in ${ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`}`,
            },
      );
      return;
    }
    if (mode === "rust") {
      if (draft.rust.length > RUST_CODE_LIMIT) {
        setRun({
          phase: "error",
          note: `Rust code is limited to ${RUST_CODE_LIMIT / 1000} KB`,
        });
        return;
      }
      rustAbort.current?.abort();
      const ctrl = new AbortController();
      rustAbort.current = ctrl;
      setOut([]);
      setRun({ phase: "running", note: "Compiling and running…" });
      try {
        const r = await runRust(draft.rust, ctrl.signal);
        const lines: OutLine[] = [];
        if (r.stderr.trim())
          lines.push({
            kind: r.success ? "info" : "err",
            text: r.stderr.trimEnd(),
          });
        if (r.stdout) lines.push({ kind: "out", text: r.stdout.trimEnd() });
        if (!r.stdout && r.success)
          lines.push({ kind: "info", text: "(no output)" });
        setOut(lines);
        setRun(
          r.success
            ? {
                phase: "done",
                note: `Finished in ${(r.durationMs / 1000).toFixed(1)} s`,
              }
            : { phase: "error", note: r.exitDetail || "Build or run failed" },
        );
      } catch (e: any) {
        if (ctrl.signal.aborted)
          return setRun({ phase: "idle", note: "Stopped" });
        const msg =
          e?.response?.data?.message ||
          "Couldn't reach the Rust runner. Check your connection and try again.";
        setOut([{ kind: "err", text: msg }]);
        setRun({
          phase: "error",
          note:
            e?.response?.status === 429
              ? "Too many runs"
              : "Runner unavailable",
        });
      }
    }
  }, [mode, draft.python, draft.rust]);

  const runNow = useCallback(() => {
    setMobileTab("output");
    if (hasSessionHint()) {
      trackFeature("code_sandbox");
      axiosInstance.post("/api/sandbox/activity", { mode }).catch(() => {});
    }
    return mode === "web" || mode === "rn" ? runPreview() : void runTerminal();
  }, [mode, runPreview, runTerminal]);

  const stop = () => {
    if (mode === "python") {
      stopPython();
      setOut((o) => [...o, { kind: "info", text: "Stopped." }]);
      setRun({ phase: "idle", note: "Stopped" });
    }
    if (mode === "rust") rustAbort.current?.abort();
  };

  useEffect(() => {
    if (mode !== "web" && mode !== "rn") return;
    if (shared === "loading" || needsRun) return;
    if (!autoRun && doc) return;
    const t = window.setTimeout(runPreview, doc ? 650 : 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, draft.web, draft.rn, draft.platform, autoRun, shared, needsRun]);

  useEffect(() => () => stopPython(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        runNow();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [runNow]);

  const update = (patch: Partial<Draft>) => {
    dirty.current = true;
    setDraft((d) => ({ ...d, ...patch }));
  };

  const switchMode = (m: SandboxMode) => {
    if (m === mode) return;
    stopPython();
    setOut([]);
    setRun({ phase: "idle" });
    setDoc("");
    setConsoleEntries([]);
    setNeedsRun(false);
    update({ mode: m });
  };

  const reset = () => {
    const label = MODES.find((m) => m.id === mode)?.short;
    if (
      !window.confirm(
        `Reset the ${label} code to the starter template? Your changes in this mode will be lost.`,
      )
    )
      return;
    const f = freshDraft();
    if (mode === "web") update({ web: f.web });
    if (mode === "python") update({ python: f.python });
    if (mode === "rust") update({ rust: f.rust });
    if (mode === "rn")
      update({
        rn: {
          lang: draft.rn.lang,
          code: draft.rn.lang === "tsx" ? RN_TEMPLATE_TS : RN_TEMPLATE_JS,
        },
      });
    setOut([]);
    setRun({ phase: "idle" });
  };

  const setRnLang = (lang: "tsx" | "jsx") => {
    if (lang === draft.rn.lang) return;
    const untouched =
      draft.rn.code === RN_TEMPLATE_TS || draft.rn.code === RN_TEMPLATE_JS;
    update({
      rn: {
        lang,
        code: untouched
          ? lang === "tsx"
            ? RN_TEMPLATE_TS
            : RN_TEMPLATE_JS
          : draft.rn.code,
      },
    });
  };

  const stateForShare = (): SharedState => {
    if (mode === "web")
      return { v: 1, mode, files: { ...draft.web }, view: draft.device };
    if (mode === "rn")
      return {
        v: 1,
        mode,
        files: { code: draft.rn.code },
        lang: draft.rn.lang,
        view: draft.platform,
      };
    return {
      v: 1,
      mode,
      files: { code: mode === "python" ? draft.python : draft.rust },
    };
  };

  const share = async (preview: boolean) => {
    setSharing(true);
    setShareMsg(null);
    try {
      const url = await buildShareUrl(stateForShare(), { preview });
      const ok = await copyText(url);
      setShareMsg(
        ok
          ? {
              tone: "ok",
              text: preview ? "Preview link copied" : "Share link copied",
            }
          : { tone: "err", text: url },
      );
    } catch (e: any) {
      setShareMsg({
        tone: "err",
        text:
          e?.response?.data?.message || "Couldn't create a link. Try again.",
      });
    } finally {
      setSharing(false);
      setShareOpen(false);
      window.setTimeout(() => setShareMsg(null), 4000);
    }
  };

  const startDrag = (e: React.PointerEvent) => {
    const el = splitRef.current;
    if (!el) return;
    e.preventDefault();
    const rect = el.getBoundingClientRect();
    const move = (ev: PointerEvent) =>
      setRatio(
        Math.min(0.75, Math.max(0.25, (ev.clientX - rect.left) / rect.width)),
      );
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.classList.remove("sbx-dragging");
    };
    document.body.classList.add("sbx-dragging");
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const editor = (() => {
    if (mode === "web") {
      const langs: Record<WebFile, EditorLang> = {
        html: "html",
        css: "css",
        js: "js",
      };
      return (
        <CodeEditor
          key={`web-${webFile}`}
          value={draft.web[webFile]}
          onChange={(v) => update({ web: { ...draft.web, [webFile]: v } })}
          lang={langs[webFile]}
          label={webFile.toUpperCase()}
          onRun={runNow}
        />
      );
    }
    if (mode === "rn")
      return (
        <CodeEditor
          key={`rn-${draft.rn.lang}`}
          value={draft.rn.code}
          onChange={(v) => update({ rn: { ...draft.rn, code: v } })}
          lang={draft.rn.lang}
          label="React Native"
          onRun={runNow}
        />
      );
    if (mode === "python")
      return (
        <CodeEditor
          key="py"
          value={draft.python}
          onChange={(v) => update({ python: v })}
          lang="python"
          label="Python"
          onRun={runNow}
        />
      );
    return (
      <CodeEditor
        key="rs"
        value={draft.rust}
        onChange={(v) => update({ rust: v })}
        lang="rust"
        label="Rust"
        onRun={runNow}
      />
    );
  })();

  const fileTabs =
    mode === "web"
      ? (["html", "css", "js"] as WebFile[]).map((f) => ({
          id: f,
          name:
            f === "html"
              ? "index.html"
              : f === "css"
                ? "style.css"
                : "script.js",
        }))
      : [
          {
            id: "main",
            name:
              mode === "python"
                ? "main.py"
                : mode === "rust"
                  ? "main.rs"
                  : draft.rn.lang === "tsx"
                    ? "App.tsx"
                    : "App.jsx",
          },
        ];

  const device = DEVICES[draft.device];
  const stageKey = `${mode}:${needsRun}:${shared}:${previewOnly}:${mobileTab}`;
  const webFit = useFit(
    mode === "web" ? device.w : null,
    mode === "web" ? device.h : null,
    stageKey,
  );
  const phoneFit = useFit(
    mode === "rn" ? 410 : null,
    mode === "rn" ? 864 : null,
    stageKey,
  );
  const running = run.phase === "loading" || run.phase === "running";

  const output = (() => {
    if (needsRun && (mode === "web" || mode === "rn")) {
      return (
        <div className="sbx-gate">
          <FlaskConical className="w-8 h-8" />
          <p className="font-semibold">This sandbox was shared with you</p>
          <p className="text-sm opacity-80">
            Have a look at the code first, then run it.
          </p>
          <button
            type="button"
            className="sbx-btn sbx-btn--run"
            onClick={runPreview}
          >
            <Play className="w-4 h-4" /> Run preview
          </button>
        </div>
      );
    }
    if (mode === "web") {
      return (
        <div className="sbx-stage" ref={webFit.ref}>
          {device.w ? (
            <div
              className="sbx-device"
              style={{
                width: device.w,
                height: device.h!,
                transform: `scale(${webFit.scale})`,
              }}
            >
              <iframe
                key={runId}
                ref={frameRef}
                title="Web preview"
                sandbox="allow-scripts"
                srcDoc={doc}
                className="sbx-frame"
              />
            </div>
          ) : (
            <iframe
              key={runId}
              ref={frameRef}
              title="Web preview"
              sandbox="allow-scripts"
              srcDoc={doc}
              className="sbx-frame sbx-frame--fill"
            />
          )}
        </div>
      );
    }
    if (mode === "rn") {
      return (
        <div className="sbx-stage sbx-stage--phone" ref={phoneFit.ref}>
          <div
            style={{
              transform: `scale(${phoneFit.scale})`,
              transformOrigin: "center",
            }}
          >
            <PhoneChrome platform={draft.platform}>
              <iframe
                key={runId}
                ref={frameRef}
                title="React Native preview"
                sandbox="allow-scripts"
                srcDoc={doc}
                className="sbx-frame sbx-frame--fill"
              />
            </PhoneChrome>
          </div>
        </div>
      );
    }
    return (
      <div
        className="sbx-terminal"
        role="log"
        aria-live="polite"
        aria-label={`${mode === "python" ? "Python" : "Rust"} output`}
      >
        {out.length === 0 && run.phase === "idle" && (
          <p className="sbx-terminal__hint">
            Press <kbd>Run</kbd> (or <kbd>Ctrl</kbd>+<kbd>Enter</kbd>) to{" "}
            {mode === "python"
              ? "run your Python"
              : "compile and run your Rust"}
            .
          </p>
        )}
        {out.map((l, i) => (
          <pre key={i} className={`sbx-out sbx-out--${l.kind}`}>
            {l.kind === "result" ? `→ ${l.text}` : l.text}
          </pre>
        ))}
        {running && (
          <p className="sbx-terminal__status">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> {run.note}
          </p>
        )}
      </div>
    );
  })();

  return (
    <div className={`sbx ${previewOnly ? "sbx--preview" : ""}`}>
      {/* ── Top Bar ── */}
      <header className="sbx-top">
        <div className="sbx-top__left">
          <Link
            to={signedIn ? PATHS.subjects : "/"}
            className="sbx-iconbtn"
            aria-label={signedIn ? "Back to the app" : "Back to Yare Height"}
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="sbx-brand-badge" aria-hidden="true">
            <Code2 className="w-4 h-4" />
          </span>
          <div className="sbx-heading">
            <div className="sbx-title-row">
              <h1 className="sbx-title">Code Sandbox</h1>
              <span
                className="sbx-beta"
                title="Beta: a new feature we're still improving."
                aria-label="Beta feature"
              >
                BETA
              </span>
            </div>
            <p className="sbx-subtitle">Coding tutorial &amp; practice space</p>
          </div>
        </div>

        {!previewOnly && (
          <div
            className="sbx-modes"
            role="tablist"
            aria-label="Language and target"
          >
            {MODES.map((m) => (
              <button
                key={m.id}
                role="tab"
                aria-selected={mode === m.id}
                type="button"
                onClick={() => switchMode(m.id)}
                className={`sbx-mode ${mode === m.id ? "sbx-mode--on" : ""}`}
                title={m.label}
              >
                {mode === m.id && (
                  <span className="sbx-mode__dot" aria-hidden="true" />
                )}
                {m.short}
              </button>
            ))}
          </div>
        )}

        <div className="sbx-top__right">
          {previewOnly ? (
            <button
              type="button"
              className="sbx-btn"
              onClick={() => setPreviewOnly(false)}
            >
              <Pencil className="w-4 h-4" /> Edit code
            </button>
          ) : (
            <>
              {!betaNote && (
                <button
                  type="button"
                  className="sbx-btn sbx-btn--ghost"
                  onClick={() => toggleBanner(true)}
                  title="Show tutorial guide"
                >
                  <BookOpen className="w-4 h-4" />{" "}
                  <span className="sbx-hide-sm">Guide</span>
                </button>
              )}
              <button
                type="button"
                className="sbx-btn sbx-btn--ghost"
                onClick={reset}
                title="Go back to the starter example"
              >
                <RotateCcw className="w-4 h-4" />{" "}
                <span className="sbx-hide-sm">Reset</span>
              </button>
              <div className="relative">
                <button
                  type="button"
                  className="sbx-btn sbx-btn--ghost"
                  onClick={() => setShareOpen((o) => !o)}
                  aria-expanded={shareOpen}
                  aria-haspopup="menu"
                  disabled={sharing}
                >
                  {sharing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}{" "}
                  <span className="sbx-hide-sm">Share</span>
                </button>
                {shareOpen && (
                  <div className="sbx-menu" role="menu">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void share(false)}
                    >
                      <Link2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        <strong>Copy share link</strong>
                        <small>Opens this code, language and view</small>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void share(true)}
                    >
                      <ExternalLink className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        <strong>Copy preview link</strong>
                        <small>Opens straight to the output</small>
                      </span>
                    </button>
                  </div>
                )}
              </div>
              {running && (mode === "python" || mode === "rust") ? (
                <button
                  type="button"
                  className="sbx-btn sbx-btn--stop"
                  onClick={stop}
                >
                  <Square className="w-4 h-4" /> Stop
                </button>
              ) : (
                <button
                  type="button"
                  className="sbx-btn sbx-btn--run"
                  onClick={runNow}
                  title="Run (Ctrl/⌘ + Enter)"
                >
                  <Play className="w-4 h-4" /> Run
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {shareMsg && (
        <div className={`sbx-toast sbx-toast--${shareMsg.tone}`} role="status">
          {shareMsg.tone === "ok" ? (
            <Check className="w-4 h-4" />
          ) : (
            <AlertTriangle className="w-4 h-4" />
          )}
          <span className="truncate">{shareMsg.text}</span>
        </div>
      )}

      {betaNote && !previewOnly && (
        <div className="sbx-note" role="note" aria-labelledby="sbx-intro-title">
          <FlaskConical className="w-4 h-4 shrink-0" />
          <div className="sbx-intro">
            <p id="sbx-intro-title" className="sbx-intro__title">
              Welcome to your coding practice space{" "}
              <span aria-hidden="true">👋</span>
            </p>
            <p>
              Learn by doing. Pick a language, start from the ready-made
              example, change something and press <strong>Run</strong> to see
              what happens. Practise <strong>HTML/CSS/JS</strong>,{" "}
              <strong>Python</strong>, <strong>Rust</strong> and{" "}
              <strong>React Native</strong> mobile apps.
            </p>
            <ol className="sbx-steps" aria-label="How to use the sandbox">
              <li>
                <span>1</span> Pick a language above
              </li>
              <li>
                <span>2</span> Edit the starter example
              </li>
              <li>
                <span>3</span> Run it (<kbd>Ctrl</kbd>/<kbd>⌘</kbd>+
                <kbd>Enter</kbd>)
              </li>
              <li>
                <span>4</span> <em>Reset</em> brings back the starter
              </li>
              <li>
                <span>5</span> <em>Share</em> with your teacher
              </li>
            </ol>
            <p className="sbx-intro__beta">
              <span className="sbx-beta sbx-beta--sm">BETA</span> Python
              downloads a ~10 MB runtime on first run (timeout{" "}
              {PY_RUN_LIMIT_MS / 1000}s). Rust runs on the public Rust
              Playground (up to {RUST_CODE_LIMIT / 1000} KB, ~25s). Never paste
              passwords—anyone with a share link can view the code.
            </p>
          </div>
          <button
            type="button"
            className="sbx-iconbtn"
            aria-label="Hide the welcome guide"
            onClick={() => toggleBanner(false)}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {shared === "missing" && (
        <div className="sbx-note sbx-note--warn" role="alert">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <p>
            That share link couldn't be opened (it may be incomplete or
            expired). You're looking at your own sandbox instead.
          </p>
          <button
            type="button"
            className="sbx-iconbtn"
            aria-label="Dismiss"
            onClick={() => {
              setShared("none");
              navigate(PATHS.sandbox, { replace: true });
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Mobile Editor / Output Switcher ── */}
      {!previewOnly && (
        <div
          className="sbx-mobile-tabs"
          role="tablist"
          aria-label="Sandbox view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "editor"}
            onClick={() => setMobileTab("editor")}
            className={`sbx-mobile-tab ${mobileTab === "editor" ? "sbx-mobile-tab--on" : ""}`}
          >
            <Code2 className="w-4 h-4" /> Code Editor
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "output"}
            onClick={() => setMobileTab("output")}
            className={`sbx-mobile-tab ${mobileTab === "output" ? "sbx-mobile-tab--on" : ""}`}
          >
            <Eye className="w-4 h-4" /> Live Output
          </button>
        </div>
      )}

      {/* ── Card Split Workspace ── */}
      <div
        className="sbx-split"
        ref={splitRef}
        style={{ "--sbx-left": `${ratio * 100}%` } as React.CSSProperties}
      >
        {!previewOnly && (
          <section
            className={`sbx-pane sbx-pane--editor ${mobileTab !== "editor" ? "sbx-pane--hidden-mobile" : ""}`}
            aria-label="Code"
          >
            <div className="sbx-pane__bar">
              <div className="sbx-files" role="tablist" aria-label="Files">
                {fileTabs.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={mode !== "web" || webFile === f.id}
                    onClick={() =>
                      mode === "web" && setWebFile(f.id as WebFile)
                    }
                    className={`sbx-file ${mode !== "web" || webFile === f.id ? "sbx-file--on" : ""}`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
              {mode === "rn" && (
                <div
                  className="sbx-seg"
                  role="radiogroup"
                  aria-label="Language"
                >
                  {(["tsx", "jsx"] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      role="radio"
                      aria-checked={draft.rn.lang === l}
                      onClick={() => setRnLang(l)}
                      className={draft.rn.lang === l ? "on" : ""}
                    >
                      {l === "tsx" ? "TS" : "JS"}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sbx-pane__body">{editor}</div>
          </section>
        )}

        {!previewOnly && (
          <div
            className="sbx-gutter"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize panes"
            onPointerDown={startDrag}
          />
        )}

        <section
          className={`sbx-pane sbx-pane--output ${!previewOnly && mobileTab !== "output" ? "sbx-pane--hidden-mobile" : ""}`}
          aria-label="Output"
        >
          <div className="sbx-pane__bar">
            <span className="sbx-pane__label">
              {mode === "web"
                ? "Web preview"
                : mode === "rn"
                  ? "Mobile app preview"
                  : "Console output"}
              {(mode === "python" || mode === "rust") &&
                run.note &&
                !running && (
                  <span className={`sbx-status sbx-status--${run.phase}`}>
                    {run.note}
                  </span>
                )}
            </span>
            <div className="flex items-center gap-2">
              {mode === "web" && (
                <div className="sbx-seg" role="radiogroup" aria-label="Device">
                  {(Object.keys(DEVICES) as WebDevice[]).map((d) => {
                    const Icon = DEVICES[d].icon;
                    return (
                      <button
                        key={d}
                        type="button"
                        role="radio"
                        aria-checked={draft.device === d}
                        aria-label={DEVICES[d].label}
                        title={DEVICES[d].label}
                        onClick={() => {
                          setConsoleEntries([]);
                          update({ device: d });
                        }}
                        className={draft.device === d ? "on" : ""}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
              )}
              {mode === "rn" && (
                <div
                  className="sbx-seg"
                  role="radiogroup"
                  aria-label="Platform"
                >
                  {(["ios", "android"] as RnPlatform[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      role="radio"
                      aria-checked={draft.platform === p}
                      onClick={() => {
                        setConsoleEntries([]);
                        update({ platform: p });
                      }}
                      className={draft.platform === p ? "on" : ""}
                    >
                      {p === "ios" ? "iOS" : "Android"}
                    </button>
                  ))}
                </div>
              )}
              {(mode === "web" || mode === "rn") && (
                <label
                  className="sbx-auto"
                  title="Update the preview as you type"
                >
                  <input
                    type="checkbox"
                    checked={autoRun}
                    onChange={(e) => setAutoRun(e.target.checked)}
                  />{" "}
                  Live
                </label>
              )}
              {(mode === "python" || mode === "rust") && out.length > 0 && (
                <button
                  type="button"
                  className="sbx-iconbtn"
                  onClick={() =>
                    void copyText(out.map((l) => l.text).join("\n"))
                  }
                  title="Copy output"
                  aria-label="Copy output"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              )}
              {!previewOnly && (
                <button
                  type="button"
                  className="sbx-iconbtn"
                  onClick={() => setPreviewOnly(true)}
                  title="Full-screen preview"
                  aria-label="Full-screen preview"
                >
                  <Laptop className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className="sbx-pane__body sbx-pane__body--output">
            {shared === "loading" ? (
              <div className="sbx-gate">
                <Loader2 className="w-6 h-6 animate-spin" /> Opening shared
                sandbox…
              </div>
            ) : (
              output
            )}
          </div>
          {(mode === "web" || mode === "rn") && !needsRun && (
            <ConsolePanel
              entries={consoleEntries}
              onClear={() => setConsoleEntries([])}
              open={consoleOpen}
              onToggle={() => setConsoleOpen((o) => !o)}
            />
          )}
        </section>
      </div>
    </div>
  );
}
