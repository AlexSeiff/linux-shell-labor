import type { ParamExp, ParamMod, Word, WordPart } from './ast';
import { HOME } from './api';
import type { Interp } from './interpreter';
import { braceSequence, collate, escapeGlob, globRegex, hasGlob, unescapeGlob } from './pattern';
import { canAccess } from './fs';

/** Fehler bei der Expansion (z. B. unbound variable): bricht den Befehl ab. */
export class ExpansionFailure extends Error {}

interface Seg {
  s: string;
  /** quotiert: kein Splitting, kein Globbing */
  q: boolean;
  /** Ergebnis einer unquotierten Expansion: wird an IFS geteilt */
  split: boolean;
}
interface Field {
  segs: Seg[];
  has: boolean;
}

class Builder {
  fields: Field[] = [];
  cur: Field = { segs: [], has: false };
  add(s: string, q: boolean, split: boolean): void {
    this.cur.segs.push({ s, q, split });
    if (q || (s && !split)) this.cur.has = true;
  }
  brk(): void {
    this.fields.push(this.cur);
    this.cur = { segs: [], has: false };
  }
  finish(): Field[] {
    this.fields.push(this.cur);
    return this.fields;
  }
}

function isAtParam(p: WordPart): boolean {
  return p.t === 'param' && p.p.op !== 'len' && (p.p.name === '@' || p.p.index === '@');
}

function expandParts(sh: Interp, parts: WordPart[], b: Builder, inDq: boolean): void {
  for (const p of parts) {
    switch (p.t) {
      case 'lit':
        b.add(p.v, inDq, false);
        break;
      case 'sq':
      case 'esc':
        b.add(p.v, true, false);
        break;
      case 'dq':
        if (!(p.parts.length === 1 && isAtParam(p.parts[0]))) b.add('', true, false);
        expandParts(sh, p.parts, b, true);
        break;
      case 'param': {
        const v = paramValue(sh, p.p, inDq);
        if (typeof v === 'object' && !Array.isArray(v)) {
          // ${x:-wort} / ${x:+wort}: Quoting im Wort bleibt erhalten, Tilde wird expandiert
          for (const q of inDq ? v.word.parts : tilde(sh, v.word.parts)) {
            // unquotierter Text im Wort wird wie ein Expansionsergebnis an IFS geteilt
            if (q.t === 'lit' && !inDq) b.add(q.v, false, true);
            else expandParts(sh, [q], b, inDq);
          }
          break;
        }
        if (Array.isArray(v)) {
          v.forEach((x, i) => {
            if (i) b.brk();
            b.add(x, true, false);
          });
        } else b.add(v, inDq, !inDq);
        break;
      }
      case 'cmd':
        b.add(sh.commandSubst(p.node), inDq, !inDq);
        break;
      case 'procsub':
        b.add(sh.processSubst(p.dir, p.node), true, false);
        break;
      case 'arith':
        b.add(String(sh.arithExpand(expandTemplate(sh, p.parts))), inDq, !inDq);
        break;
    }
  }
}

function ifsValue(sh: Interp): string {
  return sh.getScalar('IFS') ?? ' \t\n';
}

function splitField(f: Field, ifs: string): Field[] {
  if (!f.segs.some((s) => s.split && s.s)) return f.has || f.segs.some((s) => s.s) ? [f] : [];
  const out: Field[] = [];
  let cur: Seg[] = [];
  let curHas = false;
  let wsPending = false;
  const emit = () => {
    out.push({ segs: cur, has: true });
    cur = [];
    curHas = false;
  };
  for (const seg of f.segs) {
    if (!seg.split || !ifs) {
      cur.push({ s: seg.s, q: seg.q, split: false });
      if (seg.q || seg.s) {
        curHas = true;
        wsPending = false;
      }
      continue;
    }
    let buf = '';
    for (const ch of seg.s) {
      if (ifs.includes(ch)) {
        if (buf) {
          cur.push({ s: buf, q: false, split: false });
          buf = '';
          curHas = true;
        }
        if (ch === ' ' || ch === '\t' || ch === '\n') {
          if (curHas) {
            emit();
            wsPending = true;
          }
        } else if (wsPending && !curHas) wsPending = false;
        else {
          emit();
          wsPending = false;
        }
      } else {
        buf += ch;
        wsPending = false;
      }
    }
    if (buf) {
      cur.push({ s: buf, q: false, split: false });
      curHas = true;
    }
  }
  if (curHas) emit();
  return out;
}

function fieldText(f: Field): string {
  return f.segs.map((s) => s.s).join('');
}

function globField(sh: Interp, f: Field): string[] {
  const text = fieldText(f);
  if (sh.opts.f || !f.segs.some((s) => !s.q && /[*?[]/.test(s.s))) return [text];
  const pat = f.segs.map((s) => (s.q ? escapeGlob(s.s) : s.s)).join('');
  if (!hasGlob(pat)) return [text];
  const m = globExpand(sh, pat);
  return m.length ? m : sh.shopt.has('nullglob') ? [] : [text];
}

export function globExpand(sh: Interp, pattern: string): string[] {
  const fs = sh.fs;
  const trailing = pattern.endsWith('/');
  const segs = pattern.split('/').filter((s, i) => s !== '' || i === 0);
  let paths: string[] = [pattern.startsWith('/') ? '/' : ''];
  if (segs[0] === '') segs.shift();
  const join = (base: string, name: string) => (base === '' ? name : base.endsWith('/') ? base + name : base + '/' + name);
  segs.forEach((seg, idx) => {
    const last = idx === segs.length - 1;
    const next: string[] = [];
    for (const base of paths) {
      const dirAbs = sh.abs(base === '' ? '.' : base);
      if (!hasGlob(seg)) {
        const p = join(base, unescapeGlob(seg));
        const n = fs.node(sh.abs(p));
        if (n && (last ? !trailing || n.kind === 'dir' : n.kind === 'dir')) next.push(p);
        continue;
      }
      const dn = fs.node(dirAbs);
      if (!dn || dn.kind !== 'dir' || !canAccess(dn, 4)) continue;
      const re = globRegex(seg);
      const dotOk = seg.startsWith('.') || seg.startsWith('\\.') || sh.shopt.has('dotglob');
      for (const name of dn.children.keys()) {
        if (name.startsWith('.') && !dotOk) continue;
        if (!re.test(name)) continue;
        const child = dn.children.get(name)!;
        if (!last || trailing) {
          if (child.kind !== 'dir') continue;
        }
        next.push(join(base, name));
      }
    }
    paths = next;
  });
  return paths.map((p) => (trailing ? p + '/' : p)).sort(collate);
}

// ---------- Brace-Expansion ----------

type Item = string | WordPart;

function expandItems(items: Item[], guard: { n: number }): Item[][] {
  if (++guard.n > 20000) return [items];
  for (let i = 0; i < items.length; i++) {
    if (items[i] !== '{') continue;
    let depth = 0;
    const commas: number[] = [];
    let close = -1;
    for (let j = i; j < items.length; j++) {
      const it = items[j];
      if (it === '{') depth++;
      else if (it === '}') {
        if (--depth === 0) {
          close = j;
          break;
        }
      } else if (it === ',' && depth === 1) commas.push(j);
    }
    if (close < 0) continue;
    const prefix = items.slice(0, i);
    const suffix = items.slice(close + 1);
    if (commas.length) {
      const out: Item[][] = [];
      let s = i + 1;
      for (const c of [...commas, close]) {
        out.push(...expandItems([...prefix, ...items.slice(s, c), ...suffix], guard));
        s = c + 1;
      }
      return out;
    }
    const inner = items.slice(i + 1, close);
    if (inner.every((x) => typeof x === 'string')) {
      const seq = braceSequence(inner.join(''));
      if (seq) {
        const out: Item[][] = [];
        for (const v of seq) out.push(...expandItems([...prefix, ...v.split(''), ...suffix], guard));
        return out;
      }
    }
  }
  return [items];
}

function braceExpand(parts: WordPart[]): WordPart[][] {
  if (!parts.some((p) => p.t === 'lit' && p.v.includes('{'))) return [parts];
  const items: Item[] = [];
  for (const p of parts) {
    if (p.t === 'lit') items.push(...p.v.split(''));
    else items.push(p);
  }
  return expandItems(items, { n: 0 }).map((its) => {
    const out: WordPart[] = [];
    let lit = '';
    for (const it of its) {
      if (typeof it === 'string') lit += it;
      else {
        if (lit) out.push({ t: 'lit', v: lit });
        lit = '';
        out.push(it);
      }
    }
    if (lit) out.push({ t: 'lit', v: lit });
    return out;
  });
}

function tilde(sh: Interp, parts: WordPart[]): WordPart[] {
  const p = parts[0];
  if (!p || p.t !== 'lit' || !p.v.startsWith('~')) return parts;
  const end = p.v.indexOf('/');
  const user = p.v.slice(1, end < 0 ? undefined : end);
  if (end < 0 && parts.length > 1) return parts;
  let home: string | undefined;
  if (user === '') home = sh.getScalar('HOME') ?? HOME;
  else if (user === '+') home = sh.cwd;
  else if (user === '-') home = sh.getScalar('OLDPWD');
  else if (user === 'lernende') home = HOME;
  else if (user === 'root') home = '/root';
  if (home === undefined) return parts;
  const rest = end < 0 ? '' : p.v.slice(end);
  const out: WordPart[] = [{ t: 'sq', v: home }];
  if (rest) out.push({ t: 'lit', v: rest });
  return [...out, ...parts.slice(1)];
}

// ---------- öffentliche Expansionsfunktionen ----------

export function expandWords(sh: Interp, words: Word[]): string[] {
  const out: string[] = [];
  const ifs = ifsValue(sh);
  for (const w of words) {
    for (const parts of braceExpand(w.parts)) {
      const b = new Builder();
      expandParts(sh, tilde(sh, parts), b, false);
      for (const f of b.finish()) for (const f2 of splitField(f, ifs)) out.push(...globField(sh, f2));
    }
  }
  return out;
}

function fieldsOf(sh: Interp, parts: WordPart[], inDq = false): Field[] {
  const b = new Builder();
  expandParts(sh, parts, b, inDq);
  return b.finish();
}

/** Expansion ohne Splitting/Globbing (Zuweisungen, case-Wort, Here-Strings …). */
export function expandString(sh: Interp, w: Word): string {
  return fieldsOf(sh, w.parts).map(fieldText).join(' ');
}

export function expandAssignValue(sh: Interp, w: Word): string {
  return fieldsOf(sh, tilde(sh, w.parts)).map(fieldText).join(' ');
}

/** Wie in doppelten Anführungszeichen (Here-Docs, Arithmetik). */
export function expandTemplate(sh: Interp, parts: WordPart[]): string {
  return fieldsOf(sh, parts, true).map(fieldText).join(' ');
}

/** Glob-Muster: quotierte Teile werden maskiert. */
export function expandPattern(sh: Interp, w: Word): string {
  return fieldsOf(sh, w.parts)
    .map((f) => f.segs.map((s) => (s.q ? escapeGlob(s.s) : s.s)).join(''))
    .join(' ');
}

export function expandRegex(sh: Interp, w: Word): string {
  return fieldsOf(sh, w.parts)
    .map((f) => f.segs.map((s) => (s.q ? s.s.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&') : s.s)).join(''))
    .join(' ');
}

// ---------- Parameter ----------

function unbound(name: string): never {
  throw new ExpansionFailure(`${/^\d+$/.test(name) ? '$' + name : name}: unbound variable`);
}

function listResult(sh: Interp, list: string[], kind: '@' | '*', inDq: boolean): string | string[] {
  if (!inDq) return list.join(' ');
  if (kind === '@') return list;
  const ifs = ifsValue(sh);
  return list.join(ifs.slice(0, 1));
}

function paramValue(sh: Interp, p: ParamExp, inDq: boolean): string | string[] | { word: Word } {
  if (p.bad !== undefined) throw new ExpansionFailure(`\${${p.bad}}: bad substitution`);
  let name = p.name;
  let index = p.index;
  if (p.op === 'indirect') {
    const ref = sh.getScalar(name) ?? '';
    const m = /^([A-Za-z_]\w*|\d+|[@*#?$!])(?:\[(.*)\])?$/.exec(ref);
    if (!m) throw new ExpansionFailure(`${ref}: invalid indirect expansion`);
    name = m[1];
    if (m[2] !== undefined) index = m[2] === '@' || m[2] === '*' ? m[2] : [{ t: 'lit', v: m[2] }];
    else index = undefined;
  }
  const isPos = name === '@' || name === '*';
  if (p.op === 'len') {
    if (isPos) return String(sh.params.length);
    if (index === '@' || index === '*') return String(sh.arrayValues(name).length);
    const v = index ? sh.getElemT(name, index) : sh.getScalar(name);
    if (v === undefined && sh.opts.u) unbound(name);
    return String([...(v ?? '')].length);
  }
  if (p.op === 'names') {
    const names = new Set<string>();
    for (const scope of [sh.globals, ...sh.scopes]) {
      for (const [k, v] of scope) if (k.startsWith(name) && (v.value !== undefined || v.arr)) names.add(k);
    }
    return listResult(sh, [...names].sort(), index === '*' ? '*' : '@', inDq);
  }
  if (p.op === 'keys') return listResult(sh, sh.arrayKeys(name), index === '*' ? '*' : '@', inDq);
  const isList = isPos || index === '@' || index === '*';
  const kind: '@' | '*' = name === '*' || index === '*' ? '*' : '@';
  let list: string[] = [];
  let v: string | undefined;
  if (isList) list = isPos ? sh.params : sh.arrayValues(name);
  else v = Array.isArray(index) ? sh.getElemT(name, index) : sh.getScalar(name);
  const mod = p.mod;
  if (!mod) {
    if (isList) return listResult(sh, list, kind, inDq);
    if (v === undefined && sh.opts.u) unbound(name);
    return v ?? '';
  }
  switch (mod.kind) {
    case '-':
    case '=':
    case '+':
    case '?': {
      const unset = isList ? list.length === 0 : v === undefined;
      const empty = isList ? list.join('') === '' : v === '';
      const nullish = unset || (mod.colon && empty);
      if (mod.kind === '+') return nullish ? '' : { word: mod.arg };
      if (!nullish) return isList ? listResult(sh, list, kind, inDq) : v!;
      if (mod.kind === '-') return { word: mod.arg };
      if (mod.kind === '=') {
        if (isList || !/^[A-Za-z_]/.test(name)) throw new ExpansionFailure(`$${name}: cannot assign in this way`);
        const val = expandString(sh, mod.arg);
        sh.assignParam(name, index && typeof index !== 'string' ? index : undefined, val);
        return val;
      }
      const msg = mod.arg.parts.length ? expandString(sh, mod.arg) : mod.colon ? 'parameter null or not set' : 'parameter not set';
      throw new ExpansionFailure(`${name}: ${msg}`);
    }
  }
  if (!isList && v === undefined && sh.opts.u) unbound(name);
  if (mod.kind === ':') {
    const off = sh.arithExpand(expandTemplate(sh, mod.off));
    const len = mod.len ? sh.arithExpand(expandTemplate(sh, mod.len)) : null;
    if (isList) {
      const all = isPos ? [sh.arg0, ...list] : list;
      let start = off < 0 ? all.length + off : off;
      if (isPos && off < 0 && start < 1) start = all.length + off;
      if (start < 0) return listResult(sh, [], kind, inDq);
      if (len !== null && len < 0) throw new ExpansionFailure(`${len}: substring expression < 0`);
      return listResult(sh, all.slice(start, len === null ? undefined : start + len), kind, inDq);
    }
    const chars = [...(v ?? '')];
    let start = off < 0 ? chars.length + off : off;
    if (start < 0 || start > chars.length) return '';
    let end = len === null ? chars.length : len < 0 ? chars.length + len : start + len;
    if (end < start) {
      if (len !== null && len < 0) throw new ExpansionFailure(`${len}: substring expression < 0`);
      end = start;
    }
    start = Math.max(0, start);
    return chars.slice(start, end).join('');
  }
  if (isList) return listResult(sh, list.map((s) => applyMod(sh, mod, s)), kind, inDq);
  return applyMod(sh, mod, v ?? '');
}

function applyMod(sh: Interp, mod: ParamMod, s: string): string {
  switch (mod.kind) {
    case '#':
    case '##':
    case '%':
    case '%%': {
      const re = globRegex(expandPattern(sh, mod.arg));
      const n = s.length;
      if (mod.kind === '#') {
        for (let i = 0; i <= n; i++) if (re.test(s.slice(0, i))) return s.slice(i);
      } else if (mod.kind === '##') {
        for (let i = n; i >= 0; i--) if (re.test(s.slice(0, i))) return s.slice(i);
      } else if (mod.kind === '%') {
        for (let i = n; i >= 0; i--) if (re.test(s.slice(i))) return s.slice(0, i);
      } else {
        for (let i = 0; i <= n; i++) if (re.test(s.slice(i))) return s.slice(0, i);
      }
      return s;
    }
    case '/':
    case '//':
    case '/#':
    case '/%': {
      const pat = expandPattern(sh, mod.arg);
      const repl = mod.repl ? expandString(sh, mod.repl) : '';
      if (pat === '') return s;
      const re = globRegex(pat);
      const n = s.length;
      if (mod.kind === '/#') {
        for (let i = n; i >= 0; i--) if (re.test(s.slice(0, i))) return repl + s.slice(i);
        return s;
      }
      if (mod.kind === '/%') {
        for (let i = 0; i <= n; i++) if (re.test(s.slice(i))) return s.slice(0, i) + repl;
        return s;
      }
      let out = '';
      let i = 0;
      let done = false;
      while (i < n) {
        let matched = -1;
        if (!done) {
          for (let j = n; j > i; j--) {
            if (re.test(s.slice(i, j))) {
              matched = j;
              break;
            }
          }
        }
        if (matched >= 0) {
          out += repl;
          i = matched;
          if (mod.kind === '/') done = true;
        } else out += s[i++];
      }
      return out;
    }
    case '^':
    case '^^':
    case ',':
    case ',,': {
      const upper = mod.kind[0] === '^';
      const all = mod.kind.length === 2;
      const re = mod.arg ? globRegex(expandPattern(sh, mod.arg)) : null;
      const chars = [...s];
      return chars
        .map((c, i) => {
          if (!all && i > 0) return c;
          if (re && !re.test(c)) return c;
          return upper ? c.toUpperCase() : c.toLowerCase();
        })
        .join('');
    }
  }
  return s;
}
