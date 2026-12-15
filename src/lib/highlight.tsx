import type { ReactNode } from 'react';

const KEYWORDS = new Set([
  'if', 'then', 'elif', 'else', 'fi', 'for', 'in', 'do', 'done', 'while', 'until', 'case', 'esac',
  'function', 'local', 'readonly', 'return', 'exit', 'break', 'continue', 'set', 'source', 'export',
  'declare', 'shift', 'read', 'echo', 'printf', 'unset', 'trap',
]);

const TOKEN =
  /(^#![^\n]*)|((?:^|(?<=[\s;]))#[^\n]*)|("(?:\\.|[^"\\])*"?)|('[^']*'?)|(\$\{[^}]*\}|\$\(\(|\$\(|\$[A-Za-z_]\w*|\$[0-9#@?$*!-])|(\[\[|\]\]|&&|\|\||[|;&<>]+)|(?<![\w-])(-{1,2}[A-Za-z][\w-]*)|\b([A-Za-z_]+)\b/gm;

const VAR = /\$\{[^}]*\}|\$[A-Za-z_]\w*|\$[0-9#@?$*!-]|\$\(/g;

function stringWithVars(s: string, key: string): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  VAR.lastIndex = 0;
  let n = 0;
  while ((m = VAR.exec(s))) {
    if (m.index > last) parts.push(s.slice(last, m.index));
    parts.push(
      <span key={`${key}-${n++}`} className="tk-v">
        {m[0]}
      </span>,
    );
    last = m.index + m[0].length;
  }
  parts.push(s.slice(last));
  return (
    <span key={key} className="tk-s">
      {parts}
    </span>
  );
}

/** Einfache Bash-Hervorhebung. Liefert React-Knoten für eine Zeile oder einen Block. */
export function highlight(src: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(src))) {
    if (m[0] === '') {
      TOKEN.lastIndex++;
      continue;
    }
    if (m.index > last) out.push(src.slice(last, m.index));
    const t = m[0];
    const key = `t${n++}`;
    if (m[1]) out.push(<span key={key} className="tk-sh">{t}</span>);
    else if (m[2]) out.push(<span key={key} className="tk-c">{t}</span>);
    else if (m[3]) out.push(stringWithVars(t, key));
    else if (m[4]) out.push(<span key={key} className="tk-s">{t}</span>);
    else if (m[5]) out.push(<span key={key} className="tk-v">{t}</span>);
    else if (m[6]) out.push(<span key={key} className="tk-op">{t}</span>);
    else if (m[7]) out.push(<span key={key} className="tk-opt">{t}</span>);
    else if (m[8] && KEYWORDS.has(t)) out.push(<span key={key} className="tk-k">{t}</span>);
    else out.push(t);
    last = m.index + t.length;
  }
  if (last < src.length) out.push(src.slice(last));
  return out;
}

export function Code({ code }: { code: string }) {
  return <>{highlight(code)}</>;
}
