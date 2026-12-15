import { useRef, type KeyboardEvent } from 'react';
import { highlight } from '../lib/highlight';

interface Props {
  value: string;
  onChange: (v: string) => void;
  minLines?: number;
  label?: string;
}

/** Code-Editor: Textarea über hervorgehobenem Code, mit Zeilennummern und Tab-Einrückung. */
export function Editor({ value, onChange, minLines = 8, label = 'Skript bearbeiten' }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const lines = Math.max(minLines, value.split('\n').length);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget;
    const { selectionStart: s, selectionEnd: end } = ta;
    if (e.key === 'Tab') {
      e.preventDefault();
      const lineStart = value.lastIndexOf('\n', s - 1) + 1;
      if (e.shiftKey) {
        const lead = value.slice(lineStart).match(/^ {1,4}/)?.[0].length ?? 0;
        if (!lead) return;
        onChange(value.slice(0, lineStart) + value.slice(lineStart + lead));
        requestAnimationFrame(() => ta.setSelectionRange(s - lead, end - lead));
      } else {
        onChange(value.slice(0, s) + '    ' + value.slice(end));
        requestAnimationFrame(() => ta.setSelectionRange(s + 4, s + 4));
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const lineStart = value.lastIndexOf('\n', s - 1) + 1;
      const line = value.slice(lineStart, s);
      let indent = line.match(/^\s*/)?.[0] ?? '';
      if (/(\bthen|\bdo|\{|\belse|\bin)\s*$/.test(line) || /\)\s*$/.test(line.trim()) && /^\s*[^#]*\)$/.test(line) && !/\$\(/.test(line)) {
        indent += '    ';
      }
      const insert = '\n' + indent;
      onChange(value.slice(0, s) + insert + value.slice(end));
      requestAnimationFrame(() => ta.setSelectionRange(s + insert.length, s + insert.length));
    }
  };

  return (
    <div className="editor-scroll">
      <div className="editor" onClick={() => ref.current?.focus()}>
        <div className="editor-gutter" aria-hidden>
          <pre style={{ margin: 0, padding: '0', font: 'inherit' }}>
            {Array.from({ length: lines }, (_, i) => i + 1).join('\n')}
          </pre>
        </div>
        <div className="editor-main">
          <pre aria-hidden>
            {highlight(value)}
            {'\n'}
          </pre>
          <textarea
            ref={ref}
            value={value}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-label={label}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </div>
      </div>
    </div>
  );
}
