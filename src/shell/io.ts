export const MAX_OUTPUT = 1_000_000;
export const OUTPUT_ABORT = 'Abbruch: Ausgabe zu groß (über 1 MB)';
export const LOOP_ABORT = 'Abbruch: zu viele Schritte (Endlosschleife?)';

/** Eingabestrom, der von mehreren Befehlen nacheinander gelesen werden kann. */
export class Input {
  pos = 0;
  constructor(readonly data: string) {}

  get eof(): boolean {
    return this.pos >= this.data.length;
  }

  readAll(): string {
    const s = this.data.slice(this.pos);
    this.pos = this.data.length;
    return s;
  }

  /** Liest bis einschließlich delim. null, wenn nichts mehr da ist. */
  readUntil(delim: string): { text: string; found: boolean } | null {
    if (this.eof) return null;
    const i = delim === '' ? this.data.indexOf('\0', this.pos) : this.data.indexOf(delim, this.pos);
    if (i < 0) {
      const text = this.data.slice(this.pos);
      this.pos = this.data.length;
      return { text, found: false };
    }
    const text = this.data.slice(this.pos, i);
    this.pos = i + Math.max(delim.length, 1);
    return { text, found: true };
  }

  readChars(n: number): string {
    const s = this.data.slice(this.pos, this.pos + n);
    this.pos += s.length;
    return s;
  }
}

export const EMPTY_INPUT = (): Input => new Input('');

export interface Sink {
  write(s: string): void;
  readonly tty: boolean;
}

export class AbortSignal {
  constructor(readonly message: string) {}
}

/** Sammelt Ausgabe als String (Pipe, Befehlsersetzung oder Terminal). */
export class StringSink implements Sink {
  private parts: string[] = [];
  private size = 0;
  constructor(
    readonly tty = false,
    private readonly counter?: { bytes: number },
  ) {}

  write(s: string): void {
    if (!s) return;
    this.size += s.length;
    if (this.counter) this.counter.bytes += s.length;
    if (this.size > MAX_OUTPUT || (this.counter && this.counter.bytes > MAX_OUTPUT)) throw new AbortSignal(OUTPUT_ABORT);
    this.parts.push(s);
  }

  text(): string {
    if (this.parts.length > 1) this.parts = [this.parts.join('')];
    return this.parts[0] ?? '';
  }
}

export const NULL_SINK: Sink = { write() {}, tty: false };

export interface IO {
  in: Input;
  out: Sink;
  err: Sink;
}

export class ExitSignal {
  constructor(readonly code: number) {}
}
export class ReturnSignal {
  constructor(readonly code: number) {}
}
export class BreakSignal {
  constructor(public n: number) {}
}
export class ContinueSignal {
  constructor(public n: number) {}
}
/** Fataler Expansionsfehler: bricht die Zeile (interaktiv) bzw. das Skript ab. */
export class FatalError {
  constructor(readonly code: number) {}
}
