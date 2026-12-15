export type WordPart =
  | { t: 'lit'; v: string }
  | { t: 'sq'; v: string }
  | { t: 'esc'; v: string }
  | { t: 'dq'; parts: WordPart[] }
  | { t: 'param'; p: ParamExp }
  | { t: 'cmd'; node: ListNode }
  | { t: 'procsub'; dir: '<' | '>'; node: ListNode }
  | { t: 'arith'; parts: WordPart[]; raw: string };

export interface Word {
  parts: WordPart[];
  raw: string;
  /** Array-Literal `name=(…)` als Argument (für local/declare/…). */
  arr?: Word[];
}

export type ParamMod =
  | { kind: '-' | '=' | '+' | '?'; colon: boolean; arg: Word }
  | { kind: '#' | '##' | '%' | '%%'; arg: Word }
  | { kind: '/' | '//' | '/#' | '/%'; arg: Word; repl: Word | null }
  | { kind: '^' | '^^' | ',' | ',,'; arg: Word | null }
  | { kind: ':'; off: WordPart[]; len: WordPart[] | null };

export interface ParamExp {
  name: string;
  index?: WordPart[] | '@' | '*';
  op?: 'len' | 'keys' | 'indirect' | 'names';
  mod?: ParamMod;
  /** Ungültiger Inhalt von ${…}: Fehler "bad substitution" erst bei der Expansion. */
  bad?: string;
}

export interface Redir {
  fd: number | null;
  op: string;
  target: Word;
  heredoc?: { body: string; quoted: boolean };
}

export interface Assign {
  name: string;
  index?: WordPart[];
  append: boolean;
  value?: Word;
  array?: Word[];
  raw: string;
}

export type CondExpr =
  | { k: 'and' | 'or'; a: CondExpr; b: CondExpr }
  | { k: 'not'; e: CondExpr }
  | { k: 'un'; op: string; w: Word }
  | { k: 'bin'; op: string; l: Word; r: Word }
  | { k: 'word'; w: Word };

export interface ListNode {
  t: 'list';
  items: Node[];
}

export interface CaseItem {
  pats: Word[];
  body: ListNode;
  term: string;
}

export type Node =
  | { t: 'simple'; line: number; assigns: Assign[]; words: Word[]; redirs: Redir[] }
  | { t: 'pipeline'; neg: boolean; cmds: Node[]; time?: boolean }
  | { t: 'andor'; first: Node; rest: { op: '&&' | '||'; node: Node }[] }
  | ListNode
  | { t: 'group'; body: ListNode; redirs: Redir[] }
  | { t: 'subshell'; body: ListNode; redirs: Redir[] }
  | { t: 'if'; clauses: { cond: ListNode; body: ListNode }[]; else?: ListNode; redirs: Redir[] }
  | { t: 'loop'; until: boolean; cond: ListNode; body: ListNode; redirs: Redir[] }
  | { t: 'for'; name: string; words: Word[] | null; body: ListNode; redirs: Redir[]; line: number; select?: boolean }
  | { t: 'cfor'; init: WordPart[]; cond: WordPart[]; step: WordPart[]; body: ListNode; redirs: Redir[]; line: number }
  | { t: 'case'; word: Word; items: CaseItem[]; redirs: Redir[]; line: number }
  | { t: 'func'; name: string; body: Node; line: number; src?: string }
  | { t: 'arith'; parts: WordPart[]; raw: string; line: number; redirs: Redir[] }
  | { t: 'cond'; expr: CondExpr; line: number; redirs: Redir[] };
