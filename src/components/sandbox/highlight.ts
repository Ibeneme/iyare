/**
 * Small, dependency-free syntax highlighter for the sandbox editor. Turns code into HTML with
 * `tok-*` classes. Good enough for reading code at a glance; it doesn't try to be a parser.
 */
export type EditorLang = "html" | "css" | "js" | "ts" | "jsx" | "tsx" | "python" | "rust";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type Rule = [cls: string, re: string];

const JS_KW =
  "break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|from|function|if|import|in|instanceof|let|new|of|return|super|switch|this|throw|try|typeof|var|void|while|with|yield|async|await|static|get|set|as";
const TS_KW = "interface|type|enum|implements|private|public|protected|readonly|declare|namespace|abstract|keyof|satisfies";
const JS_LIT = "true|false|null|undefined|NaN|Infinity";

const jsRules = (ts: boolean, jsx: boolean): Rule[] => [
  ["comment", String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`],
  ["string", String.raw`\`(?:\\[\s\S]|[^\\\`])*\`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'`],
  ...(jsx ? ([["tag", String.raw`<\/?[A-Za-z][\w.]*|\/?>`]] as Rule[]) : []),
  ["keyword", String.raw`\b(?:${JS_KW}${ts ? `|${TS_KW}` : ""})\b`],
  ["literal", String.raw`\b(?:${JS_LIT})\b`],
  ["number", String.raw`\b(?:0x[\da-fA-F]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)\b`],
  ["type", String.raw`\b[A-Z][A-Za-z0-9_]*\b`],
  ["fn", String.raw`\b[a-zA-Z_$][\w$]*(?=\s*\()`],
  ["punct", String.raw`=>|[{}()[\];,.]`],
];

const RULES: Record<EditorLang, Rule[]> = {
  js: jsRules(false, false),
  jsx: jsRules(false, true),
  ts: jsRules(true, false),
  tsx: jsRules(true, true),
  html: [
    ["comment", String.raw`<!--[\s\S]*?-->`],
    ["tag", String.raw`<\/?[a-zA-Z][\w-]*|\/?>|<!DOCTYPE[^>]*>`],
    ["attr", String.raw`[\w:@-]+(?=\s*=)`],
    ["string", String.raw`"[^"]*"|'[^']*'`],
    ["entity", String.raw`&[#\w]+;`],
  ],
  css: [
    ["comment", String.raw`\/\*[\s\S]*?\*\/`],
    ["string", String.raw`"[^"]*"|'[^']*'`],
    ["keyword", String.raw`@[\w-]+|!important`],
    ["attr", String.raw`[\w-]+(?=\s*:(?!:))`],
    ["number", String.raw`#[\da-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|rem|em|%|vh|vw|s|ms|deg|fr)?\b`],
    ["fn", String.raw`[\w-]+(?=\()`],
    ["type", String.raw`[.#][\w-]+|::?[\w-]+`],
    ["punct", String.raw`[{}();,]`],
  ],
  python: [
    ["comment", String.raw`#[^\n]*`],
    ["string", String.raw`[rbfuRBFU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')`],
    ["keyword", String.raw`\b(?:and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|match|case)\b`],
    ["literal", String.raw`\b(?:True|False|None)\b`],
    ["attr", String.raw`@[\w.]+`],
    ["number", String.raw`\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?j?\b`],
    ["builtin", String.raw`\b(?:print|len|range|enumerate|zip|map|filter|sum|min|max|sorted|list|dict|set|tuple|str|int|float|bool|open|type|isinstance|abs|round|any|all|input|super|self)\b`],
    ["type", String.raw`\b[A-Z][A-Za-z0-9_]*\b`],
    ["fn", String.raw`\b[a-zA-Z_]\w*(?=\s*\()`],
    ["punct", String.raw`[{}()[\]:;,.]`],
  ],
  rust: [
    ["comment", String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`],
    ["string", String.raw`b?r#*"[\s\S]*?"#*|b?"(?:\\.|[^"\\])*"|b?'(?:\\.|[^'\\])'`],
    ["keyword", String.raw`\b(?:as|async|await|break|const|continue|crate|dyn|else|enum|extern|fn|for|if|impl|in|let|loop|match|mod|move|mut|pub|ref|return|self|Self|static|struct|super|trait|type|unsafe|use|where|while)\b`],
    ["literal", String.raw`\b(?:true|false|None|Some|Ok|Err)\b`],
    ["attr", String.raw`#!?\[[^\]]*\]|'[a-z_]\w*\b(?!')`],
    ["builtin", String.raw`\b[a-z_]\w*!`],
    ["number", String.raw`\b\d[\d_]*(?:\.\d+)?(?:[iu](?:8|16|32|64|128|size)|f32|f64)?\b`],
    ["type", String.raw`\b(?:[A-Z][A-Za-z0-9_]*|i8|i16|i32|i64|i128|isize|u8|u16|u32|u64|u128|usize|f32|f64|bool|char|str|String|Vec)\b`],
    ["fn", String.raw`\b[a-z_]\w*(?=\s*[(<])`],
    ["punct", String.raw`[{}()[\];,.:&]`],
  ],
};

const compiled = new Map<EditorLang, RegExp>();
const master = (lang: EditorLang) => {
  let re = compiled.get(lang);
  if (!re) {
    re = new RegExp(RULES[lang].map(([, r]) => `(${r})`).join("|"), "g");
    compiled.set(lang, re);
  }
  return re;
};

/** Highlighted HTML for `code` (safe: every character of the input is escaped). */
export const highlight = (code: string, lang: EditorLang): string => {
  const rules = RULES[lang];
  const re = master(lang);
  re.lastIndex = 0;
  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m[0] === "") {
      re.lastIndex++;
      continue;
    }
    out += esc(code.slice(last, m.index));
    const group = m.slice(1).findIndex((g) => g !== undefined);
    const cls = rules[group]?.[0] || "plain";
    out += `<span class="tok-${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  out += esc(code.slice(last));
  // A trailing newline needs a character after it, or the last empty line collapses.
  return out + "\n ";
};
