import { describe, expect, it } from 'vitest';
import { MiniShell, type ShellSetup } from './index';

const NOW = new Date('2026-12-15T10:00:00Z');
const mk = (setup?: ShellSetup) => new MiniShell({ setup, now: NOW });
const base: ShellSetup = {
  files: { 'p/a.txt': 'alpha\n', 'p/b.txt': 'beta\nzwei\n', 'p/.versteckt': 'x', 'p/sub/c.md': '# C\n' },
  dirs: ['p/leer'],
};

describe('ls', () => {
  it('einfach, -1, -a, -A, gepipet', () => {
    const sh = mk(base);
    expect(sh.exec(`ls p`).stdout).toBe('a.txt  b.txt  leer  sub\n');
    expect(sh.exec(`ls -1 p`).stdout).toBe('a.txt\nb.txt\nleer\nsub\n');
    expect(sh.exec(`ls p | cat`).stdout).toBe('a.txt\nb.txt\nleer\nsub\n');
    expect(sh.exec(`ls p | wc -l`).stdout).toBe('4\n');
    // Sortierung wie ls in de_DE.UTF-8/en_US.UTF-8: führende Punkte zählen nicht
    expect(sh.exec(`ls -a p`).stdout).toBe('.  ..  a.txt  b.txt  leer  sub  .versteckt\n');
    expect(sh.exec(`ls -A p`).stdout).toBe('a.txt  b.txt  leer  sub  .versteckt\n');
    expect(sh.exec(`ls p/leer`).stdout).toBe('');
    expect(sh.exec(`(cd p; ls *.txt)`).stdout).toBe('a.txt  b.txt\n');
    expect(sh.exec(`ls -d p`).stdout).toBe('p\n');
    expect(sh.exec(`ls -F p`).stdout).toBe('a.txt  b.txt  leer/  sub/\n');
    expect(sh.exec(`ls -r p`).stdout).toBe('sub  leer  b.txt  a.txt\n');
  });
  it('mehrere Argumente mit Überschriften', () => {
    const sh = mk(base);
    expect(sh.exec(`ls p/sub p/leer`).stdout).toBe('p/leer:\n\np/sub:\nc.md\n');
    expect(sh.exec(`ls p/a.txt p/sub`).stdout).toBe('p/a.txt\n\np/sub:\nc.md\n');
  });
  it('-l Format', () => {
    const sh = mk(base);
    const lines = sh.exec(`ls -l p`).stdout.split('\n');
    expect(lines[0]).toMatch(/^total \d+$/);
    expect(lines[1]).toMatch(/^-rw-r--r-- 1 lernende lernende +6 \S+ +\d+ \d\d:\d\d a\.txt$/);
    expect(lines[3]).toMatch(/^drwxr-xr-x 2 lernende lernende 4096 .* leer$/);
    expect(sh.exec(`chmod 750 p/a.txt; ls -l p/a.txt`).stdout).toMatch(/^-rwxr-x--- 1 lernende lernende 6 .* p\/a\.txt\n$/);
  });
  it('Fehler', () => {
    const r = mk().exec(`ls nix; echo $?`);
    expect(r.stderr).toBe("ls: cannot access 'nix': No such file or directory\n");
    expect(r.stdout).toBe('2\n');
  });
});

describe('cat', () => {
  it('Inhalt, -n, mehrere, stdin', () => {
    const sh = mk(base);
    expect(sh.exec(`cat p/a.txt p/b.txt`).stdout).toBe('alpha\nbeta\nzwei\n');
    expect(sh.exec(`cat -n p/b.txt`).stdout).toBe('     1\tbeta\n     2\tzwei\n');
    expect(sh.exec(`echo hi | cat`).stdout).toBe('hi\n');
    expect(sh.exec(`echo hi | cat - p/a.txt`).stdout).toBe('hi\nalpha\n');
  });
  it('Fehler', () => {
    const sh = mk(base);
    let r = sh.exec(`cat fehlt.txt`);
    expect(r.stderr).toBe('cat: fehlt.txt: No such file or directory\n');
    expect(r.exitCode).toBe(1);
    r = sh.exec(`cat p`);
    expect(r.stderr).toBe('cat: p: Is a directory\n');
    expect(r.exitCode).toBe(1);
    r = sh.exec(`cat fehlt p/a.txt`);
    expect(r.stdout).toBe('alpha\n');
    expect(r.exitCode).toBe(1);
  });
});

describe('mkdir, touch, rm, rmdir', () => {
  it('mkdir', () => {
    const sh = mk(base);
    expect(sh.exec(`mkdir neu && [ -d neu ] && echo ok`).stdout).toBe('ok\n');
    let r = sh.exec(`mkdir neu`);
    expect(r.stderr).toBe("mkdir: cannot create directory 'neu': File exists\n");
    expect(r.exitCode).toBe(1);
    r = sh.exec(`mkdir a/b/c`);
    expect(r.stderr).toBe("mkdir: cannot create directory 'a/b/c': No such file or directory\n");
    expect(sh.exec(`mkdir -p a/b/c && mkdir -p a/b/c && echo ok`).stdout).toBe('ok\n');
    r = sh.exec(`mkdir`);
    expect(r.stderr).toBe("mkdir: missing operand\nTry 'mkdir --help' for more information.\n");
  });
  it('touch', () => {
    const sh = mk(base);
    expect(sh.exec(`touch t1 t2; ls t1 t2`).stdout).toBe('t1  t2\n');
    expect(sh.exec(`touch p/a.txt; cat p/a.txt`).stdout).toBe('alpha\n');
    expect(sh.exec(`touch nix/x`).stderr).toBe("touch: cannot touch 'nix/x': No such file or directory\n");
  });
  it('rm', () => {
    const sh = mk(base);
    let r = sh.exec(`rm p/sub`);
    expect(r.stderr).toBe("rm: cannot remove 'p/sub': Is a directory\n");
    expect(r.exitCode).toBe(1);
    expect(sh.exec(`rm p/a.txt; ls p/a.txt 2>/dev/null; echo $?`).stdout).toBe('2\n');
    r = sh.exec(`rm nix`);
    expect(r.stderr).toBe("rm: cannot remove 'nix': No such file or directory\n");
    expect(sh.exec(`rm -f nix; echo $?`).stdout).toBe('0\n');
    expect(sh.exec(`rm -r p/sub; [ -e p/sub ] || echo weg`).stdout).toBe('weg\n');
    expect(sh.exec(`rm -rf p; ls`).stdout).toBe('');
    expect(sh.exec(`rm`).exitCode).toBe(1);
  });
  it('rmdir', () => {
    const sh = mk(base);
    expect(sh.exec(`rmdir p/leer; echo $?`).stdout).toBe('0\n');
    const r = sh.exec(`rmdir p/sub`);
    expect(r.stderr).toBe("rmdir: failed to remove 'p/sub': Directory not empty\n");
    expect(r.exitCode).toBe(1);
  });
});

describe('cp, mv', () => {
  it('cp', () => {
    const sh = mk(base);
    expect(sh.exec(`cp p/a.txt kopie; cat kopie`).stdout).toBe('alpha\n');
    expect(sh.exec(`mkdir z; cp p/a.txt p/b.txt z; ls z`).stdout).toBe('a.txt  b.txt\n');
    let r = sh.exec(`cp p/sub z2`);
    expect(r.stderr).toBe("cp: -r not specified; omitting directory 'p/sub'\n");
    expect(r.exitCode).toBe(1);
    expect(sh.exec(`cp -r p/sub z2; cat z2/c.md`).stdout).toBe('# C\n');
    r = sh.exec(`cp nix y`);
    expect(r.stderr).toBe("cp: cannot stat 'nix': No such file or directory\n");
    r = sh.exec(`cp p/a.txt`);
    expect(r.stderr).toBe("cp: missing destination file operand after 'p/a.txt'\nTry 'cp --help' for more information.\n");
    // Kopie ist unabhängig
    expect(sh.exec(`echo neu > kopie; cat p/a.txt`).stdout).toBe('alpha\n');
  });
  it('mv', () => {
    const sh = mk(base);
    expect(sh.exec(`mv p/a.txt umbenannt; cat umbenannt; ls p`).stdout).toBe('alpha\nb.txt  leer  sub\n');
    expect(sh.exec(`mv p/sub p/leer; ls p/leer`).stdout).toBe('sub\n');
    expect(sh.exec(`mv nix y`).stderr).toBe("mv: cannot stat 'nix': No such file or directory\n");
  });
});

describe('chmod', () => {
  const mode = (sh: MiniShell, p: string) => sh.fs.getMode(sh.fs.resolve(p)).toString(8);
  it('oktal und symbolisch', () => {
    const sh = mk(base);
    expect(mode(sh, 'p/a.txt')).toBe('644');
    sh.exec(`chmod +x p/a.txt`);
    expect(mode(sh, 'p/a.txt')).toBe('755');
    sh.exec(`chmod u-x,go-r p/a.txt`);
    expect(mode(sh, 'p/a.txt')).toBe('611');
    sh.exec(`chmod 600 p/a.txt`);
    expect(mode(sh, 'p/a.txt')).toBe('600');
    sh.exec(`chmod a=r p/a.txt`);
    expect(mode(sh, 'p/a.txt')).toBe('444');
    sh.exec(`chmod u+w,g+x p/a.txt`);
    expect(mode(sh, 'p/a.txt')).toBe('654');
    sh.exec(`chmod -R 700 p`);
    expect(mode(sh, 'p/sub/c.md')).toBe('700');
    const r = sh.exec(`chmod 999 p/a.txt`);
    expect(r.stderr).toBe("chmod: invalid mode: '999'\nTry 'chmod --help' for more information.\n");
    expect(sh.exec(`chmod +x nix`).stderr).toBe("chmod: cannot access 'nix': No such file or directory\n");
  });
  it('Rechte wirken', () => {
    const sh = mk(base);
    let r = sh.exec(`chmod 000 p/a.txt; cat p/a.txt`);
    expect(r.stderr).toBe('cat: p/a.txt: Permission denied\n');
    r = sh.exec(`chmod u-w p/b.txt; echo x > p/b.txt`);
    expect(r.stderr).toBe('bash: p/b.txt: Permission denied\n');
    expect(sh.exec(`[ -w p/b.txt ] || echo nicht schreibbar`).stdout).toBe('nicht schreibbar\n');
  });
});

describe('find', () => {
  it('Reihenfolge und Filter', () => {
    const sh = mk(base);
    // GNU find nutzt die readdir-Reihenfolge; hier deterministisch sortiert wie ls
    expect(sh.exec(`find p`).stdout).toBe('p\np/a.txt\np/b.txt\np/leer\np/sub\np/sub/c.md\np/.versteckt\n');
    expect(sh.exec(`find p -name '*.txt'`).stdout).toBe('p/a.txt\np/b.txt\n');
    expect(sh.exec(`find p -type d`).stdout).toBe('p\np/leer\np/sub\n');
    expect(sh.exec(`find p -maxdepth 1 -type f`).stdout).toBe('p/a.txt\np/b.txt\np/.versteckt\n');
    expect(sh.exec(`(cd p; find . -name '*.md')`).stdout).toBe('./sub/c.md\n');
    expect(sh.exec(`find p -type f -name '*.txt' | wc -l`).stdout).toBe('2\n');
    expect(sh.exec(`find p -empty`).stdout).toBe('p/leer\n');
    expect(sh.exec(`find p -name '*.txt' -exec cat {} \\;`).stdout).toBe('alpha\nbeta\nzwei\n');
    expect(sh.exec(`find p ! -name '*.txt' -type f`).stdout).toBe('p/sub/c.md\np/.versteckt\n');
    const r = sh.exec(`find nix`);
    expect(r.stderr).toBe("find: 'nix': No such file or directory\n");
    expect(r.exitCode).toBe(1);
  });
});
