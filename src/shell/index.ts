import { HOME, HOSTNAME, USER, type Shell, type ShellSetup, type RunOptions, type ScriptOptions, type RunResult } from './api';
import { MemFS, pathDirname } from './fs';
import { Interp, Runtime } from './interpreter';
import { AbortSignal, ExitSignal, FatalError, Input, StringSink } from './io';
export * from './api';

/** Browser-only teaching shell. No commands are executed on the host computer. */
export class MiniShell implements Shell {
  readonly fs: MemFS;
  private readonly runtime: Runtime;
  private readonly interpreter: Interp;
  constructor(opts: { setup?: ShellSetup; now?: Date } = {}) {
    const now = () => opts.now ?? new Date();
    this.fs = new MemFS(() => now().getTime());
    this.runtime = new Runtime(this.fs, now);
    this.interpreter = new Interp(this.runtime, this.fs);
    for (const dir of ['/bin', '/usr/bin', '/usr/local/bin', '/etc', HOME, '/tmp', '/var/log', '/dev']) this.fs.mkdir(dir, true);
    const files: Record<string, string> = {
      '/etc/hostname': HOSTNAME + '\n',
      '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nlernende:x:1000:1000:Lernende:/home/lernende:/bin/bash\nsshd:x:100:100:sshd:/run/sshd:/usr/sbin/nologin\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin\n',
      '/var/log/syslog': Array.from({ length: 12 }, (_, i) => `Dec 15 10:00:${String(i).padStart(2, '0')} linux-labor ${i % 4 === 0 ? 'ERROR' : i % 3 === 0 ? 'WARN' : 'INFO'} service: ${i % 4 === 0 ? 'connection failed' : 'ready'}`).join('\n') + '\n',
      [HOME + '/.bashrc']: '# Bash-Konfiguration\n',
    };
    const s = opts.setup;
    for (const d of s?.dirs ?? []) this.fs.mkdir(this.fs.resolve(d, HOME), true);
    for (const [p, text] of Object.entries({ ...files, ...s?.files })) {
      const abs = this.fs.resolve(p, HOME);
      this.fs.mkdir(pathDirname(abs), true);
      this.fs.write(abs, text);
    }
    for (const p of s?.executable ?? []) this.fs.setMode(this.fs.resolve(p, HOME), 0o755);
    this.interpreter.cwd = this.fs.resolve(s?.cwd ?? HOME, HOME);
    this.fs.cwd = this.interpreter.cwd;
    const env = { HOME, USER, HOSTNAME, PATH: '/usr/local/bin:/usr/bin:/bin:/home/lernende/.local/bin', SHELL: '/bin/bash', PWD: this.cwd, ...s?.env };
    for (const [k, v] of Object.entries(env)) this.interpreter.globals.set(k, { value: v, exported: true });
    this.interpreter.initShellVars();
    this.interpreter.interactive = true;
  }
  get cwd() { return this.interpreter.cwd; }
  get history() { return this.runtime.history; }
  getVar(name: string) { return this.interpreter.getScalar(name); }
  exec(source: string, opts?: RunOptions): RunResult {
    this.runtime.history.push(source);
    return this.run(this.interpreter, source, opts);
  }
  runScript(source: string, opts?: ScriptOptions): RunResult {
    const child = this.interpreter.childShell();
    child.params = opts?.args ?? [];
    child.arg0 = child.scriptName = opts?.name ?? 'skript.sh';
    return this.run(child, source, opts);
  }
  private run(sh: Interp, source: string, opts?: RunOptions): RunResult {
    this.runtime.steps = 0;
    const stdout = new StringSink(sh.interactive);
    const stderr = new StringSink();
    const io = { in: new Input(opts?.stdin ?? ''), out: stdout, err: stderr };
    let exitCode = 0;
    let failure = '';
    try {
      exitCode = sh.interactive ? sh.runSource(source, io) : sh.runAsScript(source, io);
    } catch (e) {
      if (e instanceof ExitSignal || e instanceof FatalError) exitCode = e.code;
      else if (e instanceof AbortSignal) { exitCode = 130; failure = e.message + '\n'; }
      else { exitCode = 2; failure = `Übungs-Shell: ${e instanceof Error ? e.message : String(e)}\n`; }
    }
    sh.status = exitCode;
    this.fs.cwd = this.cwd;
    return { stdout: stdout.text(), stderr: stderr.text() + failure, exitCode };
  }
}
