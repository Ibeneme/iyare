/**
 * Python in the browser: Pyodide (CPython compiled to WebAssembly) running in a Web Worker,
 * so user code can't freeze the page or touch the app. Each run gets a fresh namespace.
 * A run that takes too long is stopped by terminating the worker.
 */

const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
export const PY_RUN_LIMIT_MS = 15_000;
const PY_LOAD_LIMIT_MS = 90_000;

const WORKER_SRC = `
let py = null;
const post = (m) => self.postMessage(m);
self.onmessage = async (e) => {
  const { code } = e.data;
  try {
    if (!py) {
      post({ type: "status", text: "Loading Python (first run downloads ~10 MB)…" });
      importScripts(${JSON.stringify(PYODIDE + "pyodide.js")});
      py = await loadPyodide({ indexURL: ${JSON.stringify(PYODIDE)} });
      py.setStdin({ stdin: () => { throw new Error("input() isn't supported in the sandbox. Set values in code instead."); } });
    }
    post({ type: "started" });
    py.setStdout({ batched: (s) => post({ type: "stdout", text: s }) });
    py.setStderr({ batched: (s) => post({ type: "stderr", text: s }) });
    try { await py.loadPackagesFromImports(code, { messageCallback: (m) => post({ type: "status", text: m }) }); } catch (err) {}
    const ns = py.globals.get("dict")();
    try {
      const result = await py.runPythonAsync(code, { globals: ns });
      let repr = null;
      if (result !== undefined && result !== null) {
        try { repr = py.globals.get("repr")(result); } catch (_) { repr = String(result); }
        if (result && typeof result.destroy === "function") result.destroy();
      }
      post({ type: "result", repr });
    } finally {
      ns.destroy();
    }
  } catch (err) {
    post({ type: "error", text: String((err && err.message) || err) });
  }
  post({ type: "done" });
};
`;

export type PyEvent =
  | { type: "status"; text: string }
  | { type: "started" }
  | { type: "stdout" | "stderr"; text: string }
  | { type: "result"; repr: string | null }
  | { type: "error"; text: string }
  | { type: "done" }
  | { type: "timeout"; ms: number };

let worker: Worker | null = null;
let busy = false;

const makeWorker = () => new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" })));

/** Stops a running program (and throws the loaded runtime away; the next run reloads it). */
export const stopPython = () => {
  worker?.terminate();
  worker = null;
  busy = false;
};

/** Runs code, streaming events to `on`. Resolves when the run finishes, fails or is stopped. */
export const runPython = (code: string, on: (e: PyEvent) => void): Promise<void> =>
  new Promise((resolve) => {
    if (busy) stopPython();
    if (!worker) worker = makeWorker();
    busy = true;
    const w = worker;
    let timer = window.setTimeout(() => expire(PY_LOAD_LIMIT_MS), PY_LOAD_LIMIT_MS);
    const expire = (ms: number) => {
      stopPython();
      on({ type: "timeout", ms });
      resolve();
    };
    w.onmessage = (e: MessageEvent<PyEvent>) => {
      const ev = e.data;
      if (ev.type === "started") {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => expire(PY_RUN_LIMIT_MS), PY_RUN_LIMIT_MS);
      }
      on(ev);
      if (ev.type === "done") {
        window.clearTimeout(timer);
        busy = false;
        resolve();
      }
    };
    w.onerror = (e) => {
      window.clearTimeout(timer);
      on({ type: "error", text: e.message || "The Python runtime couldn't start (it needs an internet connection the first time)." });
      stopPython();
      resolve();
    };
    w.postMessage({ code });
  });
