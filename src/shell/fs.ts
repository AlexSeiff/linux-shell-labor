import { HOME, USER, type VirtualFS } from './api';

export type FsCode = 'ENOENT' | 'ENOTDIR' | 'EISDIR' | 'EEXIST' | 'ENOTEMPTY' | 'EACCES' | 'EINVAL' | 'EPERM';

const MESSAGES: Record<FsCode, string> = {
  ENOENT: 'No such file or directory',
  ENOTDIR: 'Not a directory',
  EISDIR: 'Is a directory',
  EEXIST: 'File exists',
  ENOTEMPTY: 'Directory not empty',
  EACCES: 'Permission denied',
  EINVAL: 'Invalid argument',
  EPERM: 'Operation not permitted',
};

export class FsError extends Error {
  constructor(
    readonly code: FsCode,
    readonly path: string,
  ) {
    super(MESSAGES[code]);
  }
}

/** Fehlermeldungstext (z. B. "No such file or directory") für FsError, sonst weiterwerfen. */
export function errText(e: unknown): string {
  if (e instanceof FsError) return e.message;
  throw e;
}

interface NodeBase {
  mode: number;
  owner: string;
  mtime: number;
}
export interface FileNode extends NodeBase {
  kind: 'file';
  content: string;
}
export interface DirNode extends NodeBase {
  kind: 'dir';
  children: Map<string, FsNode>;
}
export type FsNode = FileNode | DirNode;

export function normalize(path: string): string {
  const out: string[] = [];
  for (const seg of path.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') out.pop();
    else out.push(seg);
  }
  return '/' + out.join('/');
}

export function pathDirname(p: string): string {
  const s = p.replace(/\/+$/, '');
  if (!s) return '/';
  const i = s.lastIndexOf('/');
  if (i < 0) return '.';
  if (i === 0) return '/';
  return s.slice(0, i).replace(/\/+$/, '') || '/';
}

export function pathBasename(p: string): string {
  const s = p.replace(/\/+$/, '');
  if (!s) return p ? '/' : '';
  return s.slice(s.lastIndexOf('/') + 1);
}

/** Zugriffsprüfung für den (einzigen) Benutzer "lernende". bit: 4=r, 2=w, 1=x */
export function canAccess(node: FsNode, bit: number): boolean {
  if (node.owner === USER) return ((node.mode >> 6) & bit) !== 0;
  return (node.mode & bit) !== 0;
}

export function byteLength(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff) {
      n += 4;
      i++;
    } else n += 3;
  }
  return n;
}

export class MemFS implements VirtualFS {
  readonly root: DirNode;
  /** Bezugsverzeichnis für relative Pfade (wird von der Shell aktualisiert). */
  cwd = HOME;

  constructor(readonly clock: () => number) {
    this.root = { kind: 'dir', children: new Map(), mode: 0o755, owner: 'root', mtime: clock() };
  }

  resolve(path: string, cwd: string = this.cwd): string {
    if (path === '~' || path.startsWith('~/')) path = HOME + path.slice(1);
    return normalize(path.startsWith('/') ? path : cwd + '/' + path);
  }

  /** Knoten oder Fehlercode (ENOENT / ENOTDIR). */
  lookup(path: string): FsNode | FsCode {
    const abs = this.resolve(path);
    let cur: FsNode = this.root;
    for (const seg of abs.split('/')) {
      if (!seg) continue;
      if (cur.kind !== 'dir') return 'ENOTDIR';
      const n = cur.children.get(seg);
      if (!n) return 'ENOENT';
      cur = n;
    }
    return cur;
  }

  node(path: string): FsNode | undefined {
    const n = this.lookup(path);
    return typeof n === 'string' ? undefined : n;
  }

  stat(path: string): FsNode {
    const n = this.lookup(path);
    if (typeof n === 'string') throw new FsError(n, path);
    return n;
  }

  /** Elternverzeichnis und Name eines (noch nicht existierenden) Pfads. */
  parent(path: string): { dir: DirNode; name: string; abs: string } {
    const abs = this.resolve(path);
    if (abs === '/') throw new FsError('EEXIST', path);
    const i = abs.lastIndexOf('/');
    const p = this.lookup(abs.slice(0, i) || '/');
    if (typeof p === 'string') throw new FsError(p, path);
    if (p.kind !== 'dir') throw new FsError('ENOTDIR', path);
    return { dir: p, name: abs.slice(i + 1), abs };
  }

  exists(path: string): boolean {
    return this.node(path) !== undefined;
  }
  isFile(path: string): boolean {
    return this.node(path)?.kind === 'file';
  }
  isDir(path: string): boolean {
    return this.node(path)?.kind === 'dir';
  }
  isExecutable(path: string): boolean {
    const n = this.node(path);
    return !!n && n.kind === 'file' && canAccess(n, 1);
  }

  read(path: string): string {
    const n = this.stat(path);
    if (n.kind === 'dir') throw new FsError('EISDIR', path);
    return n.content;
  }

  write(path: string, content: string, append = false): void {
    const existing = this.lookup(path);
    if (typeof existing !== 'string') {
      if (existing.kind === 'dir') throw new FsError('EISDIR', path);
      existing.content = append ? existing.content + content : content;
      existing.mtime = this.clock();
      return;
    }
    const { dir, name } = this.parent(path);
    dir.children.set(name, { kind: 'file', content, mode: 0o644, owner: USER, mtime: this.clock() });
    dir.mtime = this.clock();
  }

  mkdir(path: string, parents = false): void {
    const existing = this.lookup(path);
    if (typeof existing !== 'string') {
      if (parents && existing.kind === 'dir') return;
      throw new FsError('EEXIST', path);
    }
    if (parents) {
      const abs = this.resolve(path);
      let cur = '';
      for (const seg of abs.split('/').filter(Boolean)) {
        cur += '/' + seg;
        const n = this.lookup(cur);
        if (typeof n === 'string') this.mkdir(cur);
        else if (n.kind !== 'dir') throw new FsError('ENOTDIR', path);
      }
      return;
    }
    const { dir, name } = this.parent(path);
    dir.children.set(name, { kind: 'dir', children: new Map(), mode: 0o755, owner: USER, mtime: this.clock() });
  }

  remove(path: string, recursive = false): void {
    const n = this.stat(path);
    const abs = this.resolve(path);
    if (abs === '/') throw new FsError('EPERM', path);
    if (n.kind === 'dir' && n.children.size > 0 && !recursive) throw new FsError('ENOTEMPTY', path);
    const { dir, name } = this.parent(abs);
    dir.children.delete(name);
  }

  list(path: string): string[] {
    const n = this.stat(path);
    if (n.kind !== 'dir') throw new FsError('ENOTDIR', path);
    return [...n.children.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  }

  getMode(path: string): number {
    return this.stat(path).mode;
  }
  setMode(path: string, mode: number): void {
    this.stat(path).mode = mode & 0o7777;
  }

  /** Hängt einen Knoten unter path ein (überschreibt). */
  attach(path: string, node: FsNode): void {
    const { dir, name } = this.parent(path);
    dir.children.set(name, node);
  }

  detach(path: string): FsNode {
    const n = this.stat(path);
    const { dir, name } = this.parent(path);
    dir.children.delete(name);
    return n;
  }
}

export function cloneNode(n: FsNode, mtime: number): FsNode {
  if (n.kind === 'file') return { kind: 'file', content: n.content, mode: n.mode, owner: USER, mtime };
  const children = new Map<string, FsNode>();
  for (const [k, v] of n.children) children.set(k, cloneNode(v, mtime));
  return { kind: 'dir', children, mode: n.mode, owner: USER, mtime };
}
