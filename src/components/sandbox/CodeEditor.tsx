import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { highlight, type EditorLang } from "./highlight";

/**
 * Lightweight code editor: a transparent <textarea> over a highlighted <pre>, with line
 * numbers, 2-space Tab, auto-indent on Enter and Ctrl/⌘+Enter to run. Native undo works.
 * Keyboard users: press Esc, then Tab, to move focus out of the editor.
 */
interface Props {
  value: string;
  onChange: (value: string) => void;
  lang: EditorLang;
  label: string;
  onRun?: () => void;
  readOnly?: boolean;
}

const INDENT = "  ";

/** Inserts text at the cursor, keeping the browser's undo history where possible. */
const insertText = (ta: HTMLTextAreaElement, text: string) => {
  ta.focus();
  // execCommand keeps undo/redo working in Chrome, Edge and Safari; setRangeText is the fallback.
  const ok = typeof document.execCommand === "function" && document.execCommand("insertText", false, text);
  if (!ok) {
    ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, "end");
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  }
};

const CodeEditor: React.FC<Props> = ({ value, onChange, lang, label, onRun, readOnly }) => {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const tabTrap = useRef(true);

  const html = useMemo(() => highlight(value, lang), [value, lang]);
  const lines = useMemo(() => value.split("\n").length, [value]);

  const syncScroll = useCallback(() => {
    const ta = taRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) gutterRef.current.scrollTop = ta.scrollTop;
  }, []);

  useEffect(syncScroll, [value, syncScroll]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget;
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      onRun?.();
      return;
    }
    if (e.key === "Escape") {
      tabTrap.current = false; // next Tab leaves the editor
      return;
    }
    if (e.key === "Tab" && tabTrap.current && !readOnly) {
      e.preventDefault();
      const { selectionStart: s, selectionEnd: en } = ta;
      const startLine = value.lastIndexOf("\n", s - 1) + 1;
      if (e.shiftKey || s !== en) {
        // Indent or dedent every selected line.
        const endLine = value.indexOf("\n", en - 1) === -1 ? value.length : value.indexOf("\n", en - 1);
        const block = value.slice(startLine, endLine);
        const next = block
          .split("\n")
          .map((l) => (e.shiftKey ? l.replace(/^ {1,2}/, "") : INDENT + l))
          .join("\n");
        ta.setSelectionRange(startLine, endLine);
        insertText(ta, next);
        ta.setSelectionRange(startLine, startLine + next.length);
      } else {
        insertText(ta, INDENT);
      }
      return;
    }
    if (e.key === "Enter" && !readOnly) {
      const s = ta.selectionStart;
      const lineStart = value.lastIndexOf("\n", s - 1) + 1;
      const line = value.slice(lineStart, s);
      const indent = (line.match(/^\s*/) || [""])[0];
      const opens = /[{[(:]\s*$/.test(line) && !(lang === "html" || lang === "css" ? false : /^\s*(\/\/|#)/.test(line));
      const extra = opens && (lang !== "html") ? INDENT : "";
      if (indent || extra) {
        e.preventDefault();
        const nextChar = value[ta.selectionEnd];
        if (extra && nextChar && /[}\])]/.test(nextChar)) {
          insertText(ta, `\n${indent}${extra}\n${indent}`);
          const pos = s + 1 + indent.length + extra.length;
          ta.setSelectionRange(pos, pos);
        } else {
          insertText(ta, `\n${indent}${extra}`);
        }
      }
    }
  };

  return (
    <div className="sbx-editor">
      <div className="sbx-editor__gutter" ref={gutterRef} aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
        <div>&nbsp;</div>
      </div>
      <div className="sbx-editor__code">
        <pre ref={preRef} className="sbx-editor__pre" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
        <textarea
          ref={taRef}
          className="sbx-editor__input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => (tabTrap.current = true)}
          onScroll={syncScroll}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          wrap="off"
          readOnly={readOnly}
          aria-label={`${label} code editor. Press Escape then Tab to leave the editor.`}
          data-gramm="false"
        />
      </div>
    </div>
  );
};

export default CodeEditor;
