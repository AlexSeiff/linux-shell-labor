import { describe, expect, it } from 'vitest';
import { MiniShell, type ShellSetup } from './index';

const NOW = new Date('2026-12-15T10:00:00Z');
const mk = (setup?: ShellSetup) => new MiniShell({ setup, now: NOW });
const x = (src: string, setup?: ShellSetup, stdin?: string) => mk(setup).exec(src, { stdin });
const s = (src: string, args: string[] = [], stdin?: string) => mk().runScript(src, { args, stdin });
const out = (src: string, stdin?: string) => x(src, undefined, stdin).stdout;

describe('echo', () => {
  it('Optionen -n -e -E', () => {
    expect(out(`echo a b`)).toBe('a b\n');
    expect(out(`echo`)).toBe('\n');
    expect(out(`echo -n a; echo b`)).toBe('ab\n');
    expect(out(`echo -e 'a\\tb\\nc'`)).toBe('a\tb\nc\n');
    expect(out(`echo 'a\\tb'`)).toBe('a\\tb\n');
    expect(out(`echo -E 'a\\n'`)).toBe('a\\n\n');
    expect(out(`echo -ne 'x\\n'`)).toBe('x\n');
    expect(out(`echo -e 'a\\cb'; echo z`)).toBe('az\n');
    expect(out(`echo -x`)).toBe('-x\n');
    expect(out(`echo -- a`)).toBe('-- a\n');
    expect(out(`echo -e '\\e[1m' | od -c 2>/dev/null || echo -e '\\x41'`)).toContain('A');
  });
});

describe('printf', () => {
  it('Formate', () => {
    expect(out(`printf '%s-%s\\n' a b`)).toBe('a-b\n');
    expect(out(`printf '%d\\n' 42`)).toBe('42\n');
    expect(out(`printf '[%5s][%-5s]\\n' ab ab`)).toBe('[   ab][ab   ]\n');
    expect(out(`printf '%05d\\n' 42`)).toBe('00042\n');
    expect(out(`printf '%.2f\\n' 3.14159`)).toBe('3.14\n');
    expect(out(`printf '%x %X %o\\n' 255 255 8`)).toBe('ff FF 10\n');
    expect(out(`printf '100%%\\n'`)).toBe('100%\n');
    expect(out(`printf '%5.1f|\\n' 2.25`)).toBe('  2.2|\n');
    expect(out(`printf '%c\\n' hallo`)).toBe('h\n');
    expect(out(`printf '%b\\n' 'a\\tb'`)).toBe('a\tb\n');
    expect(out(`printf '%q\\n' 'a b'`)).toBe("a\\ b\n");
    expect(out(`printf '%3d|%-3d|\\n' 5 5`)).toBe('  5|5  |\n');
    expect(out(`printf '%+d\\n' 5`)).toBe('+5\n');
    expect(out(`printf '%.3s\\n' abcdef`)).toBe('abc\n');
    expect(out(`printf '%s'`)).toBe('');
    expect(out(`printf 'ohne newline'`)).toBe('ohne newline');
  });
  it('Format wird wiederverwendet, fehlende Argumente leer/0', () => {
    expect(out(`printf '%s\\n' a b c`)).toBe('a\nb\nc\n');
    expect(out(`printf '%s=%s\\n' a 1 b`)).toBe('a=1\nb=\n');
    expect(out(`printf '%d|%s|\\n'`)).toBe('0||\n');
    expect(out(`printf 'x\\n' a b`)).toBe('x\n');
  });
  it('Fehler und -v', () => {
    const r = x(`printf '%d\\n' abc`);
    expect(r.stdout).toBe('0\n');
    expect(r.stderr).toBe('bash: printf: abc: invalid number\n');
    expect(r.exitCode).toBe(1);
    expect(out(`printf -v v '%03d' 7; echo $v`)).toBe('007\n');
    expect(x(`printf`).exitCode).toBe(2);
    expect(out(`printf '%d\\n' "'A"`)).toBe('65\n');
    expect(out(`printf '%d\\n' 0x1f`)).toBe('31\n');
  });
});

describe('cd und pwd', () => {
  it('Wechsel und Fehler', () => {
    const sh = mk({ dirs: ['a/b'], files: { 'datei': '' } });
    expect(sh.exec(`cd a/b; pwd`).stdout).toBe('/home/lernende/a/b\n');
    expect(sh.exec(`cd ..; pwd`).stdout).toBe('/home/lernende/a\n');
    expect(sh.exec(`cd -`).stdout).toBe('/home/lernende/a/b\n');
    expect(sh.exec(`echo $OLDPWD $PWD`).stdout).toBe('/home/lernende/a /home/lernende/a/b\n');
    expect(sh.exec(`cd; pwd`).stdout).toBe('/home/lernende\n');
    expect(sh.exec(`cd /; pwd; cd ~; pwd`).stdout).toBe('/\n/home/lernende\n');
    let r = sh.exec(`cd gibtsnicht`);
    expect(r.stderr).toBe('bash: cd: gibtsnicht: No such file or directory\n');
    expect(r.exitCode).toBe(1);
    r = sh.exec(`cd datei`);
    expect(r.stderr).toBe('bash: cd: datei: Not a directory\n');
    r = sh.exec(`cd a b`);
    expect(r.stderr).toBe('bash: cd: too many arguments\n');
    expect(sh.cwd).toBe('/home/lernende');
    expect(sh.exec(`cd /../..; pwd`).stdout).toBe('/\n');
  });
  it('cd in Skripten wirkt nicht nach außen', () => {
    const sh = mk();
    sh.runScript(`cd /tmp`);
    expect(sh.cwd).toBe('/home/lernende');
    sh.exec(`cd /tmp`);
    expect(sh.cwd).toBe('/tmp');
    expect(sh.runScript(`pwd`).stdout).toBe('/tmp\n');
  });
});

describe('read', () => {
  it('Grundlagen', () => {
    expect(out(`read a; echo "[$a]"`, 'zeile eins\n')).toBe('[zeile eins]\n');
    expect(out(`read a b; echo "[$a][$b]"`, 'x y z\n')).toBe('[x][y z]\n');
    expect(out(`read a b c; echo "[$a][$b][$c]"`, 'x\n')).toBe('[x][][]\n');
    expect(out(`read; echo "[$REPLY]"`, '  roh  \n')).toBe('[  roh  ]\n');
    expect(out(`read a; echo "[$a]"`, '  getrimmt  \n')).toBe('[getrimmt]\n');
    expect(out(`IFS= read a; echo "[$a]"`, '  roh  \n')).toBe('[  roh  ]\n');
    expect(out(`read a; echo "[$a]"`, 'a\\tb\n')).toBe('[atb]\n');
    expect(out(`read -r a; echo "[$a]"`, 'a\\tb\n')).toBe('[a\\tb]\n');
    expect(out(`read a b; read c; echo $a$b$c`, '1 2\n3\n')).toBe('123\n');
  });
  it('EOF-Status und letzte Zeile ohne Newline', () => {
    expect(out(`read a; echo $? "[$a]"`, '')).toBe('1 []\n');
    expect(out(`read a; echo $? "[$a]"`, 'ohne')).toBe('1 [ohne]\n');
    expect(out(`while read l; do echo "<$l>"; done`, 'a\nb')).toBe('<a>\n');
    expect(out(`while read l || [ -n "$l" ]; do echo "<$l>"; done`, 'a\nb')).toBe('<a>\n<b>\n');
  });
  it('-p, -a, -n, -d', () => {
    const r = x(`read -p 'Name: ' n; echo "Hallo $n"`, undefined, 'Kim\n');
    expect(r.stdout).toBe('Hallo Kim\n');
    expect(r.stderr).toBe('Name: ');
    expect(out(`read -a arr; echo \${#arr[@]} \${arr[1]}`, 'a b c\n')).toBe('3 b\n');
    expect(out(`read -n 2 a; echo $a`, 'abcd\n')).toBe('ab\n');
    expect(out(`read -d , a; echo $a`, 'x,y\n')).toBe('x\n');
    expect(out(`IFS=, read -r a b; echo "$b"`, '1,2,3\n')).toBe('2,3\n');
    expect(x(`read 1abc`).stderr).toBe("bash: read: `1abc': not a valid identifier\n");
  });
  it('readonly Ziel', () => {
    const r = x(`readonly r=1; read r; echo $?`, undefined, 'x\n');
    expect(r.stderr).toBe('bash: r: readonly variable\n');
    expect(r.stdout).toBe('1\n');
  });
});

describe('export, readonly, unset, declare', () => {
  it('readonly', () => {
    let r = x(`readonly K=1; K=2; echo $K`);
    expect(r.stderr).toBe('bash: K: readonly variable\n');
    expect(r.stdout).toBe('1\n');
    r = s(`readonly K=1\nK=2\necho $?`);
    expect(r.stderr).toBe('skript.sh: line 2: K: readonly variable\n');
    expect(r.stdout).toBe('1\n');
    r = x(`readonly K=1; unset K; echo $?`);
    expect(r.stderr).toBe('bash: unset: K: cannot unset: readonly variable\n');
    expect(r.stdout).toBe('1\n');
    r = x(`declare -r Z=1; Z=3`);
    expect(r.exitCode).toBe(1);
    r = x(`readonly K=1; f() { local K=2; }; f`);
    expect(r.exitCode).toBe(1);
  });
  it('unset', () => {
    expect(out(`v=1; unset v; echo "[$v]"`)).toBe('[]\n');
    expect(out(`f() { echo f; }; unset -f f; f 2>/dev/null; echo $?`)).toBe('127\n');
    expect(out(`v=1; unset -v v; echo "[\${v-ungesetzt}]"`)).toBe('[ungesetzt]\n');
    expect(out(`unset nie_gesetzt; echo $?`)).toBe('0\n');
  });
  it('declare/typeset', () => {
    expect(out(`declare -i n=5+5; echo $n; n+=1; echo $n`)).toBe('10\n11\n');
    expect(out(`declare -a a=(1 2); echo \${a[1]}`)).toBe('2\n');
    expect(out(`declare v=1; declare -p v`)).toBe('declare -- v="1"\n');
    expect(out(`declare -a a=(x y); declare -p a`)).toBe('declare -a a=([0]="x" [1]="y")\n');
    expect(out(`export E=1; declare -p E`)).toBe('declare -x E="1"\n');
    expect(out(`typeset t=ok; echo $t`)).toBe('ok\n');
    expect(out(`f() { declare v=lokal; }; v=g; f; echo $v`)).toBe('g\n');
    expect(out(`f() { declare -g v=global; }; f; echo $v`)).toBe('global\n');
    expect(x(`declare -p nix`).stderr).toBe('bash: declare: nix: not found\n');
    expect(x(`export 1x=2`).stderr).toBe("bash: export: `1x=2': not a valid identifier\n");
  });
  it('export im Kindprozess', () => {
    const sh = mk();
    sh.exec(`export GRUSS=hallo; NICHT=x`);
    expect(sh.runScript(`echo "$GRUSS|$NICHT"`).stdout).toBe('hallo|\n');
    expect(sh.exec(`bash -c 'echo $GRUSS'`).stdout).toBe('hallo\n');
    expect(sh.exec(`printenv GRUSS`).stdout).toBe('hallo\n');
    expect(sh.exec(`env | grep -c '^GRUSS=hallo$'`).stdout).toBe('1\n');
    // Änderungen im Kind wirken nicht zurück
    sh.runScript(`export GRUSS=anders`);
    expect(sh.getVar('GRUSS')).toBe('hallo');
  });
});

describe('getopts', () => {
  it('Optionen mit und ohne Argument', () => {
    const src = `while getopts "ab:" opt; do\n  case $opt in\n    a) echo A;;\n    b) echo "B=$OPTARG";;\n    \\?) echo FEHLER;;\n  esac\ndone\nshift $((OPTIND-1))\necho "rest: $@"`;
    expect(s(src, ['-a', '-b', 'wert', 'datei']).stdout).toBe('A\nB=wert\nrest: datei\n');
    expect(s(src, ['-ab', 'x']).stdout).toBe('A\nB=x\nrest: \n');
    expect(s(src, ['-bfoo']).stdout).toBe('B=foo\nrest: \n');
    const r = s(src, ['-z']);
    expect(r.stdout).toBe('FEHLER\nrest: \n');
    expect(r.stderr).toBe('skript.sh: illegal option -- z\n');
    const r2 = s(src, ['-b']);
    expect(r2.stderr).toBe('skript.sh: option requires an argument -- b\n');
    expect(s(src, ['--', '-a']).stdout).toBe('rest: -a\n');
  });
  it('stiller Modus', () => {
    const src = `while getopts ":b:" o; do case $o in :) echo "fehlt $OPTARG";; \\?) echo "unbekannt $OPTARG";; esac; done`;
    expect(s(src, ['-x', '-b']).stdout).toBe('unbekannt x\nfehlt b\n');
  });
});

describe('mapfile, eval, source, type, command', () => {
  it('mapfile/readarray', () => {
    expect(out(`mapfile -t z; echo \${#z[@]} "\${z[1]}"`, 'a\nb b\nc\n')).toBe('3 b b\n');
    expect(out(`readarray z; printf '[%s]' "\${z[@]}"`, 'a\nb\n')).toBe('[a\n][b\n]');
    expect(out(`printf '1\\n2\\n' > f; mapfile -t z < f; echo \${z[@]}`)).toBe('1 2\n');
    expect(out(`mapfile -t z < <(printf 'x\\ny\\n'); echo \${z[1]}`)).toBe('y\n');
  });
  it('eval', () => {
    expect(out(`cmd='echo hi'; eval $cmd`)).toBe('hi\n');
    expect(out(`n=v; eval "$n=42"; echo $v`)).toBe('42\n');
    expect(out(`eval 'for i in 1 2; do echo $i; done'`)).toBe('1\n2\n');
    const r = x(`eval 'if'; echo $?`);
    expect(r.stdout).toBe('2\n');
    expect(r.stderr).toBe('bash: eval: line 1: syntax error: unexpected end of file\n');
  });
  it('type, command -v, which', () => {
    const sh = mk();
    sh.exec(`f() { :; }; alias_x=1`);
    expect(sh.exec(`type echo`).stdout).toBe('echo is a shell builtin\n');
    expect(sh.exec(`type ls`).stdout).toBe('ls is /usr/bin/ls\n');
    expect(sh.exec(`type f`).stdout.split('\n')[0]).toBe('f is a function');
    expect(sh.exec(`type if`).stdout).toBe('if is a shell keyword\n');
    expect(sh.exec(`type -t ls f echo`).stdout).toBe('file\nfunction\nbuiltin\n');
    let r = sh.exec(`type gibtsnicht`);
    expect(r.stderr).toBe('bash: type: gibtsnicht: not found\n');
    expect(r.exitCode).toBe(1);
    expect(sh.exec(`command -v ls echo f`).stdout).toBe('/usr/bin/ls\necho\nf\n');
    r = sh.exec(`command -v nix`);
    expect(r.stdout).toBe('');
    expect(r.exitCode).toBe(1);
    expect(sh.exec(`which ls`).stdout).toBe('/usr/bin/ls\n');
    expect(sh.exec(`which nix; echo $?`).stdout).toBe('1\n');
    expect(sh.exec(`ls() { echo fake; }; command ls -d /tmp`).stdout).toBe('/tmp\n');
    expect(sh.exec(`/bin/echo direkt`).stdout).toBe('direkt\n');
  });
  it('exit', () => {
    let r = s(`echo a\nexit 3\necho b`);
    expect(r.stdout).toBe('a\n');
    expect(r.exitCode).toBe(3);
    r = s(`false\nexit`);
    expect(r.exitCode).toBe(1);
    r = s(`exit 256`);
    expect(r.exitCode).toBe(0);
    r = s(`exit abc`);
    expect(r.stderr).toBe('skript.sh: line 1: exit: abc: numeric argument required\n');
    expect(r.exitCode).toBe(2);
    r = s(`(exit 4)\necho $?`);
    expect(r.stdout).toBe('4\n');
    r = s(`f() { exit 7; }\nf\necho nie`);
    expect(r.exitCode).toBe(7);
    expect(r.stdout).toBe('');
  });
  it('break/continue außerhalb von Schleifen', () => {
    const r = x(`break`);
    expect(r.stderr).toBe("bash: break: only meaningful in a `for', `while', or `until' loop\n");
    expect(r.exitCode).toBe(0);
  });
  it('true, false, :', () => {
    expect(out(`true; echo $?; false; echo $?; :; echo $?`)).toBe('0\n1\n0\n');
  });
  it('set ohne Argumente/ -o', () => {
    expect(out(`set -o | grep pipefail`)).toMatch(/^pipefail\s+off\n$/);
    expect(out(`set -o pipefail; set -o | grep pipefail`)).toMatch(/^pipefail\s+on\n$/);
    expect(x(`set -o quatsch`).stderr).toBe('bash: set: quatsch: invalid option name\n');
    expect(out(`set -e; echo $-`)).toContain('e');
  });
  it('bash -c und bash ohne x-Recht', () => {
    expect(out(`bash -c 'echo $0 $1' name eins`)).toBe('name eins\n');
    expect(x(`bash -c 'exit 9'`).exitCode).toBe(9);
    const r = x(`bash -c 'nix'`);
    expect(r.stderr).toBe('bash: line 1: nix: command not found\n');
    expect(r.exitCode).toBe(127);
    expect(out(`echo 'echo aus stdin' | bash`)).toBe('aus stdin\n');
  });
  it('kill, umask, jobs, wait', () => {
    let r = x(`kill 99999; echo $?`);
    expect(r.stderr).toBe('bash: kill: (99999) - No such process\n');
    expect(r.stdout).toBe('1\n');
    r = x(`/bin/kill -l | head -n 1`);
    expect(r.stdout).toContain('SIGKILL');
    expect(out(`umask; jobs; wait; echo $?`)).toBe('0022\n0\n');
  });
  it('exec', () => {
    let r = s(`exec >&2\necho zu-stderr`);
    expect(r.stdout).toBe('');
    expect(r.stderr).toBe('zu-stderr\n');
    const sh = mk();
    r = sh.runScript(`echo vorher\nexec > log.txt 2>&1\necho in log\nls nix`);
    expect(r.stdout).toBe('vorher\n');
    expect(r.stderr).toBe('');
    expect(sh.exec(`cat log.txt`).stdout).toBe("in log\nls: cannot access 'nix': No such file or directory\n");
    r = s(`exec echo hi\necho nie`);
    expect(r.stdout).toBe('hi\n');
    expect(r.exitCode).toBe(0);
    r = s(`exec nix\necho nie`);
    expect(r.exitCode).toBe(127);
    expect(r.stdout).toBe('');
    expect(s(`f() { exec 3>&1; echo ok; }\nf`).stdout).toBe('ok\n');
  });
  it('alias (nur interaktiv)', () => {
    const sh = mk({ dirs: ['d/x', 'd/y'] });
    expect(sh.exec(`alias ll='ls -1'`).exitCode).toBe(0);
    expect(sh.exec(`ll d`).stdout).toBe('x\ny\n');
    expect(sh.exec(`ll d > f; cat f`).stdout).toBe('x\ny\n');
    expect(sh.exec(`alias`).stdout).toBe("alias ll='ls -1'\n");
    expect(sh.exec(`alias ll`).stdout).toBe("alias ll='ls -1'\n");
    expect(sh.exec(`type ll`).stdout).toBe("ll is aliased to `ls -1'\n");
    expect(sh.exec(`alias ls='ls -F'; ls d; \\ls d`).stdout).toBe('x/  y/\nx  y\n');
    expect(sh.exec(`alias ls='ls --color=auto'; ls d`).stdout).toBe('x  y\n');
    expect(sh.exec(`unalias ls; ls -F d`).stdout).toBe('x/  y/\n');
    expect(sh.exec(`unalias nix`).stderr).toBe('bash: unalias: nix: not found\n');
    expect(sh.exec(`alias nix`).stderr).toBe('bash: alias: nix: not found\n');
    const r = sh.runScript(`ll d`);
    expect(r.stderr).toBe('skript.sh: line 1: ll: command not found\n');
  });
  it('time', () => {
    const r = x(`time echo hi`);
    expect(r.stdout).toBe('hi\n');
    expect(r.stderr).toMatch(/^\nreal\t0m0\.\d{3}s\nuser\t0m0\.\d{3}s\nsys\t0m0\.\d{3}s\n$/);
    expect(x(`time false`).exitCode).toBe(1);
    expect(x(`time sleep 1 | cat`).exitCode).toBe(0);
  });
  it('select', () => {
    const src = `PS3="Wahl: "\nselect f in Apfel Birne; do\n  echo "du: $f ($REPLY)"\n  break\ndone`;
    let r = s(src, [], '2\n');
    expect(r.stdout).toBe('du: Birne (2)\n');
    expect(r.stderr).toBe('1) Apfel\n2) Birne\nWahl: ');
    r = s(`select f in a b; do echo "[$f]"; done`, [], 'x\n1\n');
    expect(r.stdout).toBe('[]\n[a]\n');
    expect(r.stderr).toBe('1) a\n2) b\n#? #? #? \n');
  });
  it('shopt', () => {
    const setup = { files: { 'g/a.txt': '', 'g/.b.txt': '', 'g/c.log': '' } };
    expect(x(`cd g; shopt -s nullglob; echo "[*.pdf]"; for f in *.pdf; do echo nie; done`, setup).stdout).toBe('[*.pdf]\n');
    expect(x(`cd g; shopt -s nullglob; echo x *.pdf y`, setup).stdout).toBe('x y\n');
    expect(x(`cd g; shopt -s dotglob; echo *.txt`, setup).stdout).toBe('a.txt .b.txt\n');
    expect(x(`shopt -s nocasematch; [[ ABC == abc ]] && echo ja; case X in x) echo klein;; esac`).stdout).toBe('ja\nklein\n');
    expect(x(`shopt -q nullglob; echo $?; shopt -s nullglob; shopt -q nullglob; echo $?`).stdout).toBe('1\n0\n');
    expect(x(`shopt nullglob`).stdout).toBe('nullglob       \toff\n');
    expect(x(`shopt -s quatsch`).stderr).toBe('bash: shopt: quatsch: invalid shell option name\n');
    expect(s(`shopt -s lastpipe\nn=0\nprintf 'a\\nb\\n' | while read l; do n=$((n+1)); done\necho $n`).stdout).toBe('2\n');
    expect(s(`shopt -s expand_aliases\nalias q='echo q:'\nq hi`).stdout).toBe('q: hi\n');
  });
  it('trap ERR', () => {
    let r = s(`trap 'echo "Fehler in Zeile $LINENO"' ERR\necho a\nfalse\necho weiter`);
    expect(r.stdout).toBe('a\nFehler in Zeile 3\nweiter\n');
    r = s(`trap 'echo ERR' ERR\nif false; then :; fi\nfalse || true\n! true\necho ok`);
    expect(r.stdout).toBe('ok\n');
    r = s(`set -e\ntrap 'echo aufgeräumt' ERR\nfalse\necho nie`);
    expect(r.stdout).toBe('aufgeräumt\n');
    expect(r.exitCode).toBe(1);
  });
  it('declare -f und type zeigen den Funktionskörper', () => {
    const sh = mk();
    sh.exec(`gruss() { echo "Hallo $1"; }`);
    expect(sh.exec(`declare -f gruss`).stdout).toBe('gruss () \n{ \n    echo "Hallo $1"\n}\n');
    expect(sh.exec(`type gruss`).stdout).toBe('gruss is a function\ngruss () \n{ \n    echo "Hallo $1"\n}\n');
    sh.exec(`zwei() {\n  if true; then\n    echo a\n  fi\n}`);
    expect(sh.exec(`declare -f zwei`).stdout).toBe('zwei () \n{ \n    if true; then\n      echo a\n    fi\n}\n');
    expect(sh.exec(`declare -F`).stdout).toBe('declare -f gruss\ndeclare -f zwei\n');
    expect(sh.exec(`declare -f nix; echo $?`).stdout).toBe('1\n');
  });
  it('source /dev/null', () => {
    expect(out(`source /dev/null; echo $?`)).toBe('0\n');
  });
  it('BASH_SOURCE', () => {
    expect(s(`echo "\${BASH_SOURCE[0]} $BASH_SOURCE"`).stdout).toBe('skript.sh skript.sh\n');
    expect(out(`echo "[\${BASH_SOURCE[0]}]"`)).toBe('[]\n');
  });
  it('history und help', () => {
    const sh = mk();
    sh.exec('echo a');
    sh.exec('echo b');
    expect(sh.exec('history').stdout).toBe('    1  echo a\n    2  echo b\n    3  history\n');
    expect(sh.history).toEqual(['echo a', 'echo b', 'history']);
    expect(sh.exec('help').stdout).toContain('cd');
  });
});
