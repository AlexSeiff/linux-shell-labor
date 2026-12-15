import { describe, expect, it } from 'vitest';
import { MiniShell, type ShellSetup } from './index';

const NOW = new Date('2026-12-15T10:00:00Z');
const mk = (setup?: ShellSetup) => new MiniShell({ setup, now: NOW });
/** Interaktiv ausführen (frische Shell). */
const x = (src: string, setup?: ShellSetup, stdin?: string) => mk(setup).exec(src, { stdin });
/** Als Skript ausführen (frische Shell). */
const s = (src: string, args: string[] = [], setup?: ShellSetup, stdin?: string) => mk(setup).runScript(src, { args, stdin });
const out = (src: string, setup?: ShellSetup) => x(src, setup).stdout;
const sout = (src: string, args: string[] = [], setup?: ShellSetup) => s(src, args, setup).stdout;

describe('Quoting', () => {
  it('einfache und doppelte Anführungszeichen', () => {
    expect(out(`echo 'a  b' "c  d" e`)).toBe('a  b c  d e\n');
    expect(out(`v=x; echo '$v' "$v" "\\$v" \\$v`)).toBe('$v x $v $v\n');
    expect(out(`echo "a'b" 'a"b'`)).toBe(`a'b a"b\n`);
    expect(out(`echo "x\\"y" "a\\\\b" "a\\nb"`)).toBe('x"y a\\b a\\nb\n');
    expect(out(`echo a\\ b\\*c`)).toBe('a b*c\n');
    expect(out(`echo ''`)).toBe('\n');
    expect(out(`echo "" x`)).toBe(' x\n');
  });
  it("ANSI-C-Quoting $'..'", () => {
    expect(out(`echo $'a\\tb\\nc'`)).toBe('a\tb\nc\n');
    expect(out(`echo $'it\\'s'`)).toBe("it's\n");
    expect(out(`echo $'\\x41\\101'`)).toBe('AA\n');
    expect(out(`echo "$'x'"`)).toBe("$'x'\n");
  });
  it('Kommentare', () => {
    expect(out(`echo a # kommentar`)).toBe('a\n');
    expect(out(`echo a#b`)).toBe('a#b\n');
    expect(out(`echo '#x' "#y" \\#z`)).toBe('#x #y #z\n');
    expect(out(`# nur Kommentar`)).toBe('');
    expect(x(`# nur Kommentar`).exitCode).toBe(0);
  });
  it('Zeilenfortsetzung', () => {
    expect(out(`echo a \\\nb`)).toBe('a b\n');
    expect(out(`ec\\\nho x`)).toBe('x\n');
    expect(out(`echo "a\\\nb"`)).toBe('ab\n');
    expect(out(`echo 'a\\\nb'`)).toBe('a\\\nb\n');
  });
});

describe('Wortaufteilung (IFS)', () => {
  it('unquotierte Variablen werden geteilt', () => {
    expect(out(`v="a   b  c"; for w in $v; do echo "[$w]"; done`)).toBe('[a]\n[b]\n[c]\n');
    expect(out(`v="a   b"; echo "$v"; echo $v`)).toBe('a   b\na b\n');
    expect(out(`v="  x  "; printf '[%s]\\n' $v`)).toBe('[x]\n');
    expect(out(`v=""; printf '[%s]\\n' $v "$v"`)).toBe('[]\n');
  });
  it('eigenes IFS', () => {
    expect(out(`IFS=:; v="a:b::c"; printf '[%s]' $v; echo`)).toBe('[a][b][][c]\n');
    expect(out(`IFS=,; v="1,2"; set -- $v; echo $#`)).toBe('2\n');
    expect(out(`v="a b"; IFS=; printf '[%s]' $v; echo`)).toBe('[a b]\n');
    expect(out(`IFS=: read -r a b <<< "x:y z"; echo "$a|$b"`)).toBe('x|y z\n');
  });
  it('"$*" verwendet das erste IFS-Zeichen', () => {
    expect(out(`set -- a b c; IFS=-; echo "$*"`)).toBe('a-b-c\n');
  });
});

describe('Globbing', () => {
  const setup = { files: { 'g/a.txt': '', 'g/b.txt': '', 'g/c.log': '', 'g/.hidden.txt': '', 'g/sub/d.txt': '' } };
  it('*, ?, [..]', () => {
    expect(out(`cd g; echo *.txt`, setup)).toBe('a.txt b.txt\n');
    expect(out(`cd g; echo ?.log`, setup)).toBe('c.log\n');
    expect(out(`cd g; echo [ab].txt`, setup)).toBe('a.txt b.txt\n');
    expect(out(`cd g; echo [!a].txt`, setup)).toBe('b.txt\n');
    expect(out(`echo g/*/*.txt`, setup)).toBe('g/sub/d.txt\n');
    expect(out(`cd g; echo *`, setup)).toBe('a.txt b.txt c.log sub\n');
  });
  it('kein Treffer → Muster bleibt stehen', () => {
    expect(out(`cd g; echo *.pdf`, setup)).toBe('*.pdf\n');
    expect(x(`cd g; ls *.pdf`, setup).stderr).toBe("ls: cannot access '*.pdf': No such file or directory\n");
  });
  it('versteckte Dateien nur mit führendem Punkt', () => {
    expect(out(`cd g; echo .*.txt`, setup)).toBe('.hidden.txt\n');
    expect(out(`cd g; echo *hidden*`, setup)).toBe('*hidden*\n');
  });
  it('quotierte Muster werden nicht expandiert', () => {
    expect(out(`cd g; echo "*.txt" '*.txt' \\*.txt`, setup)).toBe('*.txt *.txt *.txt\n');
    expect(out(`cd g; v='*.txt'; echo $v; echo "$v"`, setup)).toBe('a.txt b.txt\n*.txt\n');
    expect(out(`cd g; set -f; echo *.txt`, setup)).toBe('*.txt\n');
  });
});

describe('Klammer- und Tilde-Expansion', () => {
  it('Brace-Expansion', () => {
    expect(out(`echo {a,b,c}`)).toBe('a b c\n');
    expect(out(`echo x{a,b}y`)).toBe('xay xby\n');
    expect(out(`echo {1..5}`)).toBe('1 2 3 4 5\n');
    expect(out(`echo {5..1}`)).toBe('5 4 3 2 1\n');
    expect(out(`echo {01..03}`)).toBe('01 02 03\n');
    expect(out(`echo {a..e}`)).toBe('a b c d e\n');
    expect(out(`echo {1..10..3}`)).toBe('1 4 7 10\n');
    expect(out(`echo {a,b}{1,2}`)).toBe('a1 a2 b1 b2\n');
    expect(out(`echo {a,{b,c}}`)).toBe('a b c\n');
    expect(out(`echo {a}`)).toBe('{a}\n');
    expect(out(`echo "{a,b}" '{1..3}'`)).toBe('{a,b} {1..3}\n');
    expect(out(`v=x; echo {$v,y}`)).toBe('x y\n');
    expect(out(`mkdir -p d/{x,y}; ls d`)).toBe('x  y\n');
  });
  it('Tilde', () => {
    expect(out(`echo ~`)).toBe('/home/lernende\n');
    expect(out(`echo ~/x "~" '~'`)).toBe('/home/lernende/x ~ ~\n');
    expect(out(`v=~/a; echo $v`)).toBe('/home/lernende/a\n');
    expect(out(`echo a~`)).toBe('a~\n');
    expect(out(`echo ~root`)).toBe('/root\n');
  });
});

describe('Variablen und Arrays', () => {
  it('Zuweisung und Ausgabe', () => {
    expect(out(`a=1; b=$a$a; echo $b \${a}x $ax.`)).toBe('11 1x .\n');
    expect(out(`a=1 b=2; echo $a$b`)).toBe('12\n');
    expect(out(`a="x y"; b=$a; echo "$b"`)).toBe('x y\n');
    expect(out(`a=1; a+=2; echo $a`)).toBe('12\n');
    expect(x(`a = 1`).stderr).toBe('bash: a: command not found\n');
    expect(x(`a = 1`).exitCode).toBe(127);
  });
  it('Vorangestellte Zuweisung gilt nur für den Befehl', () => {
    const sh = mk();
    expect(sh.exec(`X=1 bash -c 'echo $X'`).stdout).toBe('1\n');
    expect(sh.exec(`echo "[$X]"`).stdout).toBe('[]\n');
  });
  it('indizierte Arrays', () => {
    expect(out(`a=(x y z); echo \${a[0]} \${a[2]} $a`)).toBe('x z x\n');
    expect(out(`a=(x y z); echo \${#a[@]} \${!a[@]}`)).toBe('3 0 1 2\n');
    expect(out(`a=(x y z); echo "\${a[@]}"; echo \${a[-1]}`)).toBe('x y z\nz\n');
    expect(out(`a=(x); a+=(y "z w"); printf '[%s]' "\${a[@]}"; echo`)).toBe('[x][y][z w]\n');
    expect(out(`a=(x); a[5]=f; echo \${#a[@]} \${!a[@]}`)).toBe('2 0 5\n');
    expect(out(`a=("a b" c); for i in "\${a[@]}"; do echo "<$i>"; done`)).toBe('<a b>\n<c>\n');
    expect(out(`a=("a b" c); for i in \${a[@]}; do echo "<$i>"; done`)).toBe('<a>\n<b>\n<c>\n');
    expect(out(`a=("a b" c); for i in "\${a[*]}"; do echo "<$i>"; done`)).toBe('<a b c>\n');
    expect(out(`a=(x y z); unset 'a[1]'; echo \${a[@]} \${#a[@]}`)).toBe('x z 2\n');
    expect(out(`a=(1 2 3); echo \${a[@]:1}`)).toBe('2 3\n');
    expect(out(`a=(x y); echo \${#a[0]}`)).toBe('1\n');
    expect(out(`i=1; a=(x y); echo \${a[i]} \${a[$i]} \${a[i-1]}`)).toBe('y y x\n');
    expect(out(`a=(); echo \${#a[@]}`)).toBe('0\n');
  });
  it('assoziative Arrays', () => {
    expect(out(`declare -A m; m[x]=1; m[y]=2; echo \${m[x]} \${#m[@]}`)).toBe('1 2\n');
  });
});

describe('Parameter-Expansion', () => {
  it(':- := :+ :?', () => {
    expect(out(`echo \${u:-def} \${u-def2}`)).toBe('def def2\n');
    expect(out(`e=; echo "[\${e:-d}][\${e-d}]"`)).toBe('[d][]\n');
    expect(out(`echo \${u:=neu}; echo $u`)).toBe('neu\nneu\n');
    expect(out(`v=1; echo "[\${v:+gesetzt}][\${u:+x}]"`)).toBe('[gesetzt][]\n');
    const r = x(`echo \${u:?fehlt}; echo weiter`);
    expect(r.stderr).toBe('bash: u: fehlt\n');
    expect(r.stdout).toBe('');
    expect(r.exitCode).toBe(1);
    expect(x(`echo \${u:?}`).stderr).toBe('bash: u: parameter null or not set\n');
    const sc = s(`echo \${1:?Bitte Datei angeben}\necho nie`);
    expect(sc.stderr).toBe('skript.sh: line 1: 1: Bitte Datei angeben\n');
    expect(sc.exitCode).toBe(1);
    expect(sc.stdout).toBe('');
  });
  it('# ## % %%', () => {
    expect(out(`p=/a/b/c.tar.gz; echo \${p#*/} \${p##*/} \${p%.*} \${p%%.*}`)).toBe('a/b/c.tar.gz c.tar.gz /a/b/c.tar /a/b/c\n');
    expect(out(`f=bild.jpg; echo \${f%.jpg}.png`)).toBe('bild.png\n');
    expect(out(`f=x; echo \${f#y}`)).toBe('x\n');
  });
  it('/ // /# /%', () => {
    expect(out(`v=aXbXc; echo \${v/X/-} \${v//X/-} \${v//X}`)).toBe('a-bXc a-b-c abc\n');
    expect(out(`v=abcab; echo \${v/#ab/Z} \${v/%ab/Z}`)).toBe('Zcab abcZ\n');
    expect(out(`v="a b"; echo \${v// /_}`)).toBe('a_b\n');
    expect(out(`v=hallo; echo \${v//[al]/.}`)).toBe('h...o\n');
  });
  it('Groß-/Kleinschreibung', () => {
    expect(out(`v=hallo; echo \${v^} \${v^^}`)).toBe('Hallo HALLO\n');
    expect(out(`v=HALLO; echo \${v,} \${v,,}`)).toBe('hALLO hallo\n');
  });
  it('Standardwort behält Quoting, Tilde und Splitting', () => {
    expect(out(`set -- \${x:-"a b"}; echo $#`)).toBe('1\n');
    expect(out(`set -- \${x:-a b}; echo $#`)).toBe('2\n');
    expect(out(`set -- "\${x:-a b}"; echo $#`)).toBe('1\n');
    expect(out(`v=1; set -- \${v:+"x y" z}; echo $#`)).toBe('2\n');
    expect(out(`echo \${x:-~}/d "\${x:-~}"`)).toBe('/home/lernende/d ~\n');
    expect(out(`echo \${x:-$HOME}`)).toBe('/home/lernende\n');
    expect(out(`echo "\${x:-'q'}"`)).toBe("'q'\n");
  });
  it('extglob-Muster', () => {
    expect(out(`v=007; echo \${v##+(0)}`)).toBe('7\n');
    expect(out(`[[ 123 == +([0-9]) ]] && echo zahl; [[ 12a == +([0-9]) ]] || echo keine`)).toBe('zahl\nkeine\n');
    expect(out(`case foo.jpg in *.@(jpg|png)) echo bild;; esac`)).toBe('bild\n');
    expect(x(`cd g; echo !(*.txt)`, { files: { 'g/a.txt': '', 'g/b.log': '', 'g/c.md': '' } }).stdout).toBe('b.log c.md\n');
    expect(out(`[[ ab == ?(a)b ]] && [[ b == ?(a)b ]] && echo ok`)).toBe('ok\n');
    expect(out(`echo "@(x)" '+(y)'`)).toBe('@(x) +(y)\n');
  });
  it('Teilstrings und Länge', () => {
    expect(out(`v=abcdef; echo \${v:2} \${v:1:3} \${v: -2} \${v:(-3):2} \${#v}`)).toBe('cdef bcd ef de 6\n');
    expect(out(`v=abcdef; echo \${v:0:-2}`)).toBe('abcd\n');
    expect(out(`v=abc; echo "[\${v:5}]"`)).toBe('[]\n');
    expect(out(`v=äöü; echo \${#v}`)).toBe('3\n');
  });
  it('indirekt und Namenspräfix', () => {
    expect(out(`a=b; b=wert; echo \${!a}`)).toBe('wert\n');
    expect(out(`v1=a v2=b; echo \${!v*}; for n in "\${!v@}"; do echo $n; done`)).toBe('v1 v2\nv1\nv2\n');
  });
  it('Positionsparameter-Ausschnitte', () => {
    expect(sout(`echo "\${@:2}"; echo "\${@: -1}"; echo "\${*:1:2}"`, ['a', 'b', 'c'])).toBe('b c\nc\na b\n');
    expect(sout(`echo "\${@:0:1}"`, ['a'])).toBe('skript.sh\n');
    expect(sout(`echo \${#@} \${#*}`, ['a', 'b'])).toBe('2 2\n');
  });
  it('bad substitution', () => {
    let r = x(`echo a; echo \${v.x}; echo b`);
    expect(r.stderr).toBe('bash: ${v.x}: bad substitution\n');
    expect(r.stdout).toBe('a\n');
    expect(r.exitCode).toBe(1);
    r = s(`echo a\necho \${v.x}\necho b`);
    expect(r.stderr).toBe('skript.sh: line 2: ${v.x}: bad substitution\n');
    expect(r.stdout).toBe('a\n');
    expect(r.exitCode).toBe(1);
  });
});

describe('Spezialparameter', () => {
  it('$0 $# $@ $* $1..', () => {
    expect(sout(`echo "$0 $# $1 $2"`, ['a', 'b c'])).toBe('skript.sh 2 a b c\n');
    expect(sout(`for a in "$@"; do echo "<$a>"; done`, ['a', 'b c'])).toBe('<a>\n<b c>\n');
    expect(sout(`for a in "$*"; do echo "<$a>"; done`, ['a', 'b c'])).toBe('<a b c>\n');
    expect(sout(`for a in $@; do echo "<$a>"; done`, ['a', 'b c'])).toBe('<a>\n<b>\n<c>\n');
    expect(sout(`for a; do echo "<$a>"; done`, ['x', 'y'])).toBe('<x>\n<y>\n');
    expect(sout(`echo "[$@]"`, [])).toBe('[]\n');
    expect(sout(`printf '<%s>' "$@"; echo`, [])).toBe('<>\n');
    expect(sout(`printf '<%s>' "$@"; echo`, ['a', 'b'])).toBe('<a><b>\n');
    expect(sout(`echo $10 \${10} \${11}`, ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'zehn', 'elf'])).toBe('10 zehn elf\n');
  });
  it('shift und set --', () => {
    expect(sout(`shift; echo "$1 $#"`, ['a', 'b', 'c'])).toBe('b 2\n');
    expect(sout(`shift 2; echo "$@"`, ['a', 'b', 'c'])).toBe('c\n');
    expect(s(`shift 5`, ['a']).exitCode).toBe(1);
    expect(out(`set -- x y z; echo $# $2`)).toBe('3 y\n');
    expect(out(`set -- x; set --; echo $#`)).toBe('0\n');
  });
  it('$? und $$', () => {
    expect(out(`false; echo $?; true; echo $?`)).toBe('1\n0\n');
    expect(out(`(exit 42); echo $?`)).toBe('42\n');
    expect(out(`echo $$ | grep -c '^[0-9][0-9]*$'`)).toBe('1\n');
    expect(out(`a=$$; b=$(echo $$); [ $a = $b ] && echo gleich`)).toBe('gleich\n');
    expect(out(`nichtda 2>/dev/null; echo $?`)).toBe('127\n');
  });
});

describe('Befehlsersetzung', () => {
  it('$(..) und Backticks', () => {
    expect(out(`echo "[$(printf 'a\\n\\n\\n')]"`)).toBe('[a]\n');
    expect(out(`echo $(echo $(echo tief))`)).toBe('tief\n');
    expect(out('echo `echo alt`')).toBe('alt\n');
    expect(out(`v=$(echo "a  b"); echo "$v"; echo $(echo "a  b")`)).toBe('a  b\na b\n');
    expect(out(`echo "$(echo "inner \\"q\\"")"`)).toBe('inner "q"\n');
    expect(out(`x=$(false); echo $?`)).toBe('1\n');
    expect(out(`x=$(exit 3); echo $?`)).toBe('3\n');
    expect(out(`echo $(echo a; echo b)`)).toBe('a b\n');
    expect(out(`echo "$(echo a; echo b)"`)).toBe('a\nb\n');
    expect(out(`printf 'inhalt\\n' > f; echo "$(< f)"`)).toBe('inhalt\n');
    expect(out(`v=1; echo $(v=2; echo $v); echo $v`)).toBe('2\n1\n');
    expect(out(`echo $(case x in x) echo ja;; esac)`)).toBe('ja\n');
  });
});

describe('Arithmetik', () => {
  it('$(( ))', () => {
    expect(out(`echo $((1+2*3)) $(( (1+2)*3 )) $((7/2)) $((7%3)) $((2**10)) $((-7/2))`)).toBe('7 9 3 1 1024 -3\n');
    expect(out(`a=5; echo $((a+1)) $(($a*2)) $((a > 3)) $((a == 5 ? 10 : 20))`)).toBe('6 10 1 10\n');
    expect(out(`echo $((0x10)) $((010)) $((2#101)) $((1<<4)) $((5&3)) $((5|3)) $((5^3)) $((!0)) $((~0))`)).toBe('16 8 5 16 1 7 6 1 -1\n');
    expect(out(`echo $((u + 1))`)).toBe('1\n');
    expect(out(`a=3; echo $((a++)) $a $((++a)) $((a--)) $((a-=2)) $a`)).toBe('3 4 5 5 2 2\n');
    expect(out(`a=2; ((a*=3)); echo $a`)).toBe('6\n');
    expect(out(`a="1+2"; echo $((a*2))`)).toBe('6\n');
    expect(out(`echo $(( 1, 2 ))`)).toBe('2\n');
    expect(out(`echo $((3 > 2 && 0 || 5))`)).toBe('1\n');
  });
  it('Fehler', () => {
    let r = x(`echo $((1/0)); echo weiter`);
    expect(r.stderr).toBe('bash: 1/0: division by 0 (error token is "0")\n');
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toBe('');
    r = s(`echo $((1/0))\necho weiter`);
    expect(r.stderr).toBe('skript.sh: line 1: 1/0: division by 0 (error token is "0")\n');
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toBe('');
    r = x(`echo $((2 +))`);
    expect(r.stderr).toBe('bash: 2 +: syntax error: operand expected (error token is "+")\n');
    r = x(`(( 5/0 )); echo $?`);
    expect(r.stderr).toBe('bash: ((: 5/0: division by 0 (error token is "0")\n');
    expect(r.stdout).toBe('1\n');
    r = x(`v=abc; echo $((v))`);
    expect(r.stdout).toBe('0\n');
    r = x(`let 'x=1/0'`);
    expect(r.stderr).toBe('bash: let: x=1/0: division by 0 (error token is "0")\n');
    expect(r.exitCode).toBe(1);
    expect(out(`echo $((1<<40)) $(( (1<<40) | 1 )) $((~5))`)).toBe('1099511627776 1099511627777 -6\n');
    expect(out(`echo $((08))`)).toBe('');
    expect(x(`echo $((08))`).stderr).toBe('bash: 08: value too great for base (error token is "08")\n');
  });
  it('(( )) und let als Befehl', () => {
    expect(out(`(( 2 > 1 )) && echo ja; (( 0 )) || echo nein`)).toBe('ja\nnein\n');
    expect(out(`i=0; (( i++ )); echo $? $i`)).toBe('1 1\n');
    expect(out(`i=0; (( ++i )); echo $? $i`)).toBe('0 1\n');
    expect(out(`let a=2+3 b=a*2; echo $a $b`)).toBe('5 10\n');
    expect(out(`let "c = 1 + 1"; echo $c`)).toBe('2\n');
    expect(out(`let x=0; echo $?`)).toBe('1\n');
    expect(s(`set -e\ni=0\n(( i++ ))\necho nie`).stdout).toBe('');
  });
});

describe('Pipelines und Listen', () => {
  it('Pipes, !, && ||', () => {
    expect(out(`echo hallo | tr a-z A-Z`)).toBe('HALLO\n');
    expect(out(`printf 'b\\na\\n' | sort | head -n 1`)).toBe('a\n');
    expect(out(`! false; echo $?; ! true; echo $?`)).toBe('0\n1\n');
    expect(out(`true && echo a || echo b`)).toBe('a\n');
    expect(out(`false && echo a || echo b`)).toBe('b\n');
    expect(out(`false || false && echo x; echo $?`)).toBe('1\n');
    expect(out(`true || echo nie && echo ja`)).toBe('ja\n');
    expect(out(`false | true; echo $?`)).toBe('0\n');
    expect(out(`true | false; echo $?`)).toBe('1\n');
    expect(out(`false | true; echo \${PIPESTATUS[@]}`)).toBe('1 0\n');
    expect(out(`echo a |\n  cat`)).toBe('a\n');
    expect(out(`true &&\n echo b`)).toBe('b\n');
  });
  it('Gruppen und Subshells', () => {
    expect(out(`{ echo a; echo b; } | wc -l`)).toBe('2\n');
    expect(out(`v=1; { v=2; }; echo $v`)).toBe('2\n');
    expect(out(`v=1; (v=2; echo $v); echo $v`)).toBe('2\n1\n');
    expect(out(`(cd /tmp; pwd); pwd`)).toBe('/tmp\n/home/lernende\n');
    expect(out(`(exit 3); echo $?`)).toBe('3\n');
    expect(out(`f() { echo in; }; (f)`)).toBe('in\n');
    expect(out(`(echo a; echo b) > f; cat f`)).toBe('a\nb\n');
  });
  it('while read in einer Pipe läuft in einer Subshell', () => {
    expect(out(`n=0; printf 'a\\nb\\n' | while read l; do n=$((n+1)); done; echo $n`)).toBe('0\n');
    expect(out(`n=0; while read l; do n=$((n+1)); done < <(printf 'a\\nb\\n'); echo $n`)).toBe('2\n');
    expect(out(`printf 'a\\nb\\n' > f; n=0; while read l; do n=$((n+1)); done < f; echo $n`)).toBe('2\n');
  });
  it('Prozessersetzung', () => {
    expect(out(`cat <(echo a) <(echo b)`)).toBe('a\nb\n');
    expect(out(`echo <(true)`)).toBe('/dev/fd/63\n');
    expect(out(`wc -l <(printf '1\\n2\\n')`)).toBe('2 /dev/fd/63\n');
    expect(out(`n=0; while read l; do n=$((n+1)); done < <(printf 'a\\nb\\n'); echo $n`)).toBe('2\n');
    expect(out(`echo hallo > >(tr a-z A-Z)`)).toBe('HALLO\n');
    expect(out(`cat <(echo a); ls /dev/fd`)).toBe('a\n');
  });
});

describe('Umleitungen', () => {
  it('> >> < 2> &>', () => {
    const sh = mk();
    expect(sh.exec(`echo a > f; echo b >> f; cat f`).stdout).toBe('a\nb\n');
    expect(sh.exec(`echo neu > f; cat < f`).stdout).toBe('neu\n');
    let r = sh.exec(`ls fehlt 2> err; cat err`);
    expect(r.stdout).toBe("ls: cannot access 'fehlt': No such file or directory\n");
    expect(r.stderr).toBe('');
    r = sh.exec(`{ echo o; echo e >&2; } &> both; cat both`);
    expect(r.stdout).toBe('o\ne\n');
    r = sh.exec(`{ echo o; echo e >&2; } > out 2>&1; cat out`);
    expect(r.stdout).toBe('o\ne\n');
    r = sh.exec(`{ echo o; echo e >&2; } 2>&1 > out2`);
    expect(r.stdout).toBe('e\n');
    expect(sh.exec(`cat out2`).stdout).toBe('o\n');
    r = sh.exec(`echo fehler >&2`);
    expect(r.stderr).toBe('fehler\n');
    expect(r.stdout).toBe('');
    r = sh.exec(`echo weg > /dev/null; ls fehlt 2>/dev/null; echo $?`);
    expect(r.stdout).toBe('2\n');
    expect(r.stderr).toBe('');
    expect(sh.exec(`> leer; wc -c < leer`).stdout).toBe('0\n');
    expect(sh.exec(`echo x 1> g; cat g`).stdout).toBe('x\n');
    expect(sh.exec(`{ echo e >&2; } 2>&1 | wc -l`).stdout).toBe('1\n');
    expect(sh.exec(`ls fehlt |& wc -l`).stdout).toBe('1\n');
  });
  it('Fehler bei Umleitungen', () => {
    let r = x(`cat < fehlt`);
    expect(r.stderr).toBe('bash: fehlt: No such file or directory\n');
    expect(r.exitCode).toBe(1);
    r = x(`echo x > /nope/f`);
    expect(r.stderr).toBe('bash: /nope/f: No such file or directory\n');
    expect(r.exitCode).toBe(1);
    r = x(`f="a b"; echo x > $f`);
    expect(r.stderr).toBe('bash: $f: ambiguous redirect\n');
    r = x(`echo x > /tmp`);
    expect(r.stderr).toBe('bash: /tmp: Is a directory\n');
  });
  it('Here-Doc und Here-String', () => {
    expect(out(`n=Welt; cat <<EOF\nHallo $n\n$((1+1)) \\$n\nEOF`)).toBe('Hallo Welt\n2 $n\n');
    expect(out(`n=Welt; cat <<'EOF'\nHallo $n\nEOF`)).toBe('Hallo $n\n');
    expect(out(`cat <<"EOF"\n$x\nEOF`)).toBe('$x\n');
    expect(out(`cat <<-EOF\n\t\teingerückt\n\tEOF`)).toBe('eingerückt\n');
    expect(out(`cat <<EOF | tr a-z A-Z\nabc\nEOF`)).toBe('ABC\n');
    expect(out(`cat <<EOF\nEOF`)).toBe('');
    expect(out(`cat <<< "a b"`)).toBe('a b\n');
    expect(out(`v=5; cat <<< $v`)).toBe('5\n');
    expect(out(`read a b <<< "1 2"; echo $b$a`)).toBe('21\n');
    expect(out(`f() {\n cat <<EOF\n in func\nEOF\n}\nf`)).toBe(' in func\n');
    expect(out(`v=$(printf 'a\\nb'); cat <<EOF\n$(echo sub) $v\nEOF`)).toBe('sub a\nb\n');
    expect(out(`cat <<EOF\na\\$b \\\`x\\\` \\\\ "q" 'q'\nEOF`)).toBe('a$b `x` \\ "q" \'q\'\n');
  });
  it('Here-Doc ohne Endmarke: Warnung, Inhalt bis EOF', () => {
    let r = x(`cat <<EOF\nohne ende`);
    expect(r.stdout).toBe('ohne ende\n');
    expect(r.stderr).toBe("bash: warning: here-document at line 1 delimited by end-of-file (wanted `EOF')\n");
    r = s(`echo a\ncat <<ENDE\nx`);
    expect(r.stdout).toBe('a\nx\n');
    expect(r.stderr).toBe("skript.sh: line 3: warning: here-document at line 2 delimited by end-of-file (wanted `ENDE')\n");
  });
});

describe('Kontrollstrukturen', () => {
  it('if / elif / else', () => {
    const src = (n: number) => `n=${n}; if [ $n -lt 0 ]; then echo neg; elif [ $n -eq 0 ]; then echo null; else echo pos; fi`;
    expect(out(src(-1))).toBe('neg\n');
    expect(out(src(0))).toBe('null\n');
    expect(out(src(5))).toBe('pos\n');
    expect(out(`if false; then echo a; fi; echo $?`)).toBe('0\n');
    expect(out(`if false; then :; else (exit 4); fi; echo $?`)).toBe('4\n');
    expect(sout(`if true\nthen\n  echo ja\nfi`)).toBe('ja\n');
  });
  it('while / until', () => {
    expect(out(`i=0; while [ $i -lt 3 ]; do echo $i; i=$((i+1)); done`)).toBe('0\n1\n2\n');
    expect(out(`i=0; until [ $i -ge 2 ]; do echo $i; ((i++)); done`)).toBe('0\n1\n');
    expect(out(`while false; do :; done; echo $?`)).toBe('0\n');
    expect(out(`printf 'a b\\nc d\\n' | while read x y; do echo "$y-$x"; done`)).toBe('b-a\nd-c\n');
  });
  it('for', () => {
    expect(out(`for i in 1 2 3; do echo -n $i; done; echo`)).toBe('123\n');
    expect(out(`for i in; do echo x; done; echo ok`)).toBe('ok\n');
    expect(out(`for ((i=0; i<3; i++)); do echo $i; done`)).toBe('0\n1\n2\n');
    expect(out(`for ((i=10; i>0; i-=4)) { echo $i; }`)).toBe('10\n6\n2\n');
    expect(out(`for i in {1..3}; do :; done; echo $i`)).toBe('3\n');
    expect(sout(`for f in a b\ndo\n  echo $f\ndone`)).toBe('a\nb\n');
  });
  it('break / continue', () => {
    expect(out(`for i in 1 2 3 4; do [ $i = 3 ] && break; echo $i; done`)).toBe('1\n2\n');
    expect(out(`for i in 1 2 3; do [ $i = 2 ] && continue; echo $i; done`)).toBe('1\n3\n');
    expect(out(`for i in 1 2; do for j in a b; do [ $j = b ] && break 2; echo $i$j; done; done`)).toBe('1a\n');
    expect(out(`for i in 1 2; do for j in a b; do [ $j = a ] && continue 2; echo $i$j; done; done; echo fertig`)).toBe('fertig\n');
  });
  it('case', () => {
    const c = (w: string) => out(`case "${w}" in\n  a|b) echo ab;;\n  *.txt) echo text;;\n  [0-9]*) echo zahl;;\n  "*") echo stern;;\n  *) echo sonst;;\nesac`);
    expect(c('a')).toBe('ab\n');
    expect(c('b')).toBe('ab\n');
    expect(c('x.txt')).toBe('text\n');
    expect(c('42')).toBe('zahl\n');
    expect(c('*')).toBe('stern\n');
    expect(c('zz')).toBe('sonst\n');
    expect(out(`case x in y) echo y;; esac; echo $?`)).toBe('0\n');
    expect(out(`case a in a) echo 1;& b) echo 2;; c) echo 3;; esac`)).toBe('1\n2\n');
    expect(out(`case a in (a) echo ok;; esac`)).toBe('ok\n');
    expect(out(`v=a; case $v in $v) echo var;; esac`)).toBe('var\n');
  });
  it('Funktionen, local, return, Rekursion', () => {
    expect(out(`f() { echo "$1-$2 $#"; }; f a b`)).toBe('a-b 2\n');
    expect(out(`function g { echo g; }; g`)).toBe('g\n');
    expect(out(`function h() { echo h; }; h`)).toBe('h\n');
    expect(out(`f() { return 3; }; f; echo $?`)).toBe('3\n');
    expect(out(`f() { false; }; f; echo $?`)).toBe('1\n');
    expect(out(`v=g; f() { local v=l; echo $v; }; f; echo $v`)).toBe('l\ng\n');
    expect(out(`v=g; f() { v=l; }; f; echo $v`)).toBe('l\n');
    expect(out(`f() { local v=f; g; }; g() { echo $v; }; v=global; f`)).toBe('f\n');
    expect(out(`f() { local x; x=1; }; f; echo "[$x]"`)).toBe('[]\n');
    expect(out(`fak() { if [ $1 -le 1 ]; then echo 1; else echo $(( $1 * $(fak $(($1-1))) )); fi; }; fak 5`)).toBe('120\n');
    expect(out(`f() { echo "$0"; }; f`)).toBe('bash\n');
    expect(sout(`f() { echo "$0 $1"; }; f x`)).toBe('skript.sh x\n');
    expect(out(`f() { shift; echo $@; }; f a b c`)).toBe('b c\n');
    expect(out(`set -- outer; f() { :; }; f inner; echo $1`)).toBe('outer\n');
    expect(out(`f() {\n  echo multi\n}\nf`)).toBe('multi\n');
    expect(out(`f() { echo $FUNCNAME; }; f`)).toBe('f\n');
    const r = x(`local x=1`);
    expect(r.stderr).toBe('bash: local: can only be used in a function\n');
    expect(r.exitCode).toBe(1);
    expect(x(`return`).stderr).toBe("bash: return: can only `return' from a function or sourced script\n");
  });
});

describe('[[ ]] und test', () => {
  const setup = { files: { 'd/f.txt': 'x', 'd/leer': '' }, executable: ['d/f.txt'] };
  const t = (expr: string) => x(`${expr}; echo $?`, setup).stdout;
  it('Dateitests', () => {
    expect(t(`[ -e d/f.txt ]`)).toBe('0\n');
    expect(t(`[ -f d ]`)).toBe('1\n');
    expect(t(`[ -d d ]`)).toBe('0\n');
    expect(t(`[ -s d/leer ]`)).toBe('1\n');
    expect(t(`[ -s d/f.txt ]`)).toBe('0\n');
    expect(t(`[ -x d/f.txt ]`)).toBe('0\n');
    expect(t(`[ -x d/leer ]`)).toBe('1\n');
    expect(t(`[[ -r d/leer && -w d/leer ]]`)).toBe('0\n');
    expect(t(`[[ ! -e nix ]]`)).toBe('0\n');
    expect(t(`test -d /tmp`)).toBe('0\n');
  });
  it('Strings', () => {
    expect(t(`[ abc = abc ]`)).toBe('0\n');
    expect(t(`[ abc != abc ]`)).toBe('1\n');
    expect(t(`[ -z "" ]`)).toBe('0\n');
    expect(t(`[ -n "" ]`)).toBe('1\n');
    expect(t(`[ x ]`)).toBe('0\n');
    expect(t(`[ "" ]`)).toBe('1\n');
    expect(t(`[ ]`)).toBe('1\n');
    expect(t(`[ a \\< b ]`)).toBe('0\n');
    expect(t(`[[ b > a ]]`)).toBe('0\n');
    expect(t(`v=""; [ -n $v ]`)).toBe('0\n');
    expect(t(`v=""; [ -n "$v" ]`)).toBe('1\n');
  });
  it('Glob vs. quotiertes Literal in [[ ]]', () => {
    expect(t(`[[ datei.txt == *.txt ]]`)).toBe('0\n');
    expect(t(`[[ datei.txt == "*.txt" ]]`)).toBe('1\n');
    expect(t(`p='*.txt'; [[ a.txt == $p ]]`)).toBe('0\n');
    expect(t(`p='*.txt'; [[ a.txt == "$p" ]]`)).toBe('1\n');
    expect(t(`[ datei.txt = *.txt ]`)).toBe('1\n');
    expect(t(`[[ abc != a* ]]`)).toBe('1\n');
  });
  it('=~ und BASH_REMATCH', () => {
    expect(out(`[[ "2026-12-15" =~ ^([0-9]+)-([0-9]+) ]] && echo \${BASH_REMATCH[0]} \${BASH_REMATCH[2]}`)).toBe('2026-12 12\n');
    expect(t(`[[ abc =~ ^b ]]`)).toBe('1\n');
    expect(t(`re='^[a-z]+$'; [[ abc =~ $re ]]`)).toBe('0\n');
    expect(t(`[[ a.c =~ "." ]] && [[ abc =~ "." ]]`)).toBe('1\n');
    expect(t(`[[ x =~ [[:alpha:]] ]]`)).toBe('0\n');
  });
  it('Zahlen', () => {
    expect(t(`[ 10 -gt 9 ]`)).toBe('0\n');
    expect(t(`[ 10 \\> 9 ]`)).toBe('1\n');
    expect(t(`[ 3 -le 3 ]`)).toBe('0\n');
    expect(t(`[ -5 -lt 0 ]`)).toBe('0\n');
    expect(t(`[[ 2+3 -eq 5 ]]`)).toBe('0\n');
    const r = x(`[ abc -eq 1 ]; echo $?`);
    expect(r.stderr).toBe('bash: [: abc: integer expression expected\n');
    expect(r.stdout).toBe('2\n');
  });
  it('Verknüpfungen', () => {
    expect(t(`[[ 1 -eq 1 && ( 2 -eq 3 || a == a ) ]]`)).toBe('0\n');
    expect(t(`[ 1 -eq 1 -a 2 -eq 3 ]`)).toBe('1\n');
    expect(t(`[ 1 -eq 1 -o 2 -eq 3 ]`)).toBe('0\n');
    expect(t(`[ ! -e nix ]`)).toBe('0\n');
    expect(t(`[ -e nix ] || [ -d d ]`)).toBe('0\n');
    expect(t(`! [ a = a ]`)).toBe('1\n');
  });
  it('Fehlermeldungen von [', () => {
    let r = x(`[ 1 = 1; echo $?`);
    expect(r.stderr).toBe("bash: [: missing `]'\n");
    expect(r.stdout).toBe('2\n');
    r = x(`leer=; [ $leer = x ]; echo $?`);
    expect(r.stderr).toBe('bash: [: =: unary operator expected\n');
    expect(r.stdout).toBe('2\n');
    r = s(`v="a b"\n[ $v = x ]\necho $?`);
    expect(r.stderr).toBe('skript.sh: line 2: [: too many arguments\n');
    expect(r.stdout).toBe('2\n');
    r = x(`[ 1 -foo 2 ]`);
    expect(r.stderr).toBe('bash: [: -foo: binary operator expected\n');
    expect(r.exitCode).toBe(2);
  });
});

describe('Shell-Optionen', () => {
  it('set -e', () => {
    let r = s(`set -e\necho a\nfalse\necho b`);
    expect(r.stdout).toBe('a\n');
    expect(r.exitCode).toBe(1);
    expect(sout(`set -e\nif false; then :; fi\necho ok`)).toBe('ok\n');
    expect(sout(`set -e\nwhile false; do :; done\necho ok`)).toBe('ok\n');
    expect(sout(`set -e\nfalse && echo nie\necho ok`)).toBe('ok\n');
    expect(sout(`set -e\nfalse || echo alt\necho ok`)).toBe('alt\nok\n');
    expect(sout(`set -e\n! true\necho ok`)).toBe('ok\n');
    expect(sout(`set -e\nfalse | true\necho ok`)).toBe('ok\n');
    r = s(`set -e\ntrue && false\necho nie`);
    expect(r.stdout).toBe('');
    expect(r.exitCode).toBe(1);
    r = s(`set -e\nf() { false; echo nach; }\nf\necho nie`);
    expect(r.stdout).toBe('');
    expect(sout(`set -e\nf() { false; echo nach; }\nf || echo fehl`)).toBe('nach\n');
    r = s(`set -e\nx=$(false)\necho nie`);
    expect(r.stdout).toBe('');
    expect(r.exitCode).toBe(1);
    r = s(`set -e\n(false)\necho nie`);
    expect(r.exitCode).toBe(1);
    r = s(`set -e\n{ false; }\necho nie`);
    expect(r.stdout).toBe('');
  });
  it('set -u', () => {
    let r = s(`set -u\necho "$x"\necho nie`);
    expect(r.stderr).toBe('skript.sh: line 2: x: unbound variable\n');
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toBe('');
    r = s(`set -u\necho "\${x:-d}"`);
    expect(r.stdout).toBe('d\n');
    expect(r.exitCode).toBe(0);
    r = s(`set -u\necho "$1"`);
    expect(r.stderr).toBe('skript.sh: line 2: $1: unbound variable\n');
    expect(sout(`set -u\necho "$@" $#`)).toBe('0\n');
    r = x(`set -u; echo $nix; echo weiter`);
    expect(r.stderr).toBe('bash: nix: unbound variable\n');
    expect(r.stdout).toBe('');
  });
  it('set -o pipefail', () => {
    expect(out(`set -o pipefail; false | true; echo $?`)).toBe('1\n');
    expect(out(`set -o pipefail; (exit 2) | (exit 3) | true; echo $?`)).toBe('3\n');
    expect(sout(`set -eo pipefail\nfalse | true\necho nie`)).toBe('');
  });
  it('set -x', () => {
    let r = s(`set -x\necho "a b" c\nv=1\necho $v`);
    expect(r.stdout).toBe('a b c\n1\n');
    expect(r.stderr).toBe("+ echo 'a b' c\n+ v=1\n+ echo 1\n");
    r = s(`set -x\nls "" | wc -l 2>/dev/null; set +x`);
    expect(r.stderr).toContain("+ ls ''\n");
    expect(r.stderr).toContain('+ wc -l\n');
    expect(r.stderr).toContain('+ set +x\n');
    r = s(`set -x\n[ 1 -eq 1 ]`);
    expect(r.stderr).toBe('+ \'[\' 1 -eq 1 \']\'\n');
    r = s(`set -x\nX=1 printenv X`);
    expect(r.stderr).toBe('+ X=1 printenv X\n');
    r = s(`set -x\nf() { echo in; }\nf a`);
    expect(r.stderr).toBe('+ f a\n+ echo in\n');
    r = s(`set -x\n(( 1 + 2 ))`);
    expect(r.stderr).toBe('+ (( 1 + 2 ))\n');
    r = s(`set -x\nv=$(echo hi)\n[[ $v == h* ]]\nx=""\na=(1 "b c")\necho $'a\\tb'`);
    expect(r.stderr).toBe("++ echo hi\n+ v=hi\n+ [[ hi == h* ]]\n+ x=\n+ a=(1 'b c')\n+ echo $'a\\tb'\n");
    r = s(`set -x\nfor i in 1 2; do :; done`);
    expect(r.stderr).toBe('+ for i in 1 2\n+ :\n+ for i in 1 2\n+ :\n');
  });
  it('trap EXIT', () => {
    let r = s(`trap 'echo bye' EXIT\necho a`);
    expect(r.stdout).toBe('a\nbye\n');
    r = s(`trap 'echo bye $?' EXIT\nexit 3`);
    expect(r.stdout).toBe('bye 3\n');
    expect(r.exitCode).toBe(3);
    r = s(`set -e\ntrap 'echo aufr' EXIT\nfalse\necho nie`);
    expect(r.stdout).toBe('aufr\n');
    expect(r.exitCode).toBe(1);
  });
});

describe('Syntaxfehler und Robustheit', () => {
  it('Syntaxfehler: Status 2, bash-ähnliche Meldung, keine Exceptions', () => {
    let r = x(`if true; then echo a`);
    expect(r.stderr).toBe('bash: syntax error: unexpected end of file\n');
    expect(r.exitCode).toBe(2);
    r = x(`echo a; fi`);
    expect(r.stderr).toBe("bash: syntax error near unexpected token `fi'\n");
    expect(r.exitCode).toBe(2);
    expect(r.stdout).toBe('');
    r = x(`echo )`);
    expect(r.stderr).toBe("bash: syntax error near unexpected token `)'\n");
    r = x(`| cat`);
    expect(r.stderr).toBe("bash: syntax error near unexpected token `|'\n");
    r = x(`echo a &&`);
    expect(r.stderr).toBe('bash: syntax error: unexpected end of file\n');
    r = x(`echo "offen`);
    expect(r.stderr).toBe('bash: unexpected EOF while looking for matching `"\'\n');
    expect(r.exitCode).toBe(2);
    r = s(`echo a\nfor i in 1 2; echo $i; done`);
    expect(r.stdout).toBe('a\n');
    expect(r.stderr).toBe("skript.sh: line 2: syntax error near unexpected token `echo'\n");
    expect(r.exitCode).toBe(2);
    r = s(`echo a\nif true; then\necho b\n`);
    expect(r.stderr).toBe('skript.sh: line 4: syntax error: unexpected end of file\n');
    r = x(`while true; do done`);
    expect(r.stderr).toBe("bash: syntax error near unexpected token `done'\n");
    r = x(`case x in`);
    expect(r.exitCode).toBe(2);
    r = x(`f() echo x`);
    expect(r.exitCode).toBe(2);
    r = x(`a=(1 2`);
    expect(r.exitCode).toBe(2);
    r = x(`echo $(echo`);
    expect(r.exitCode).toBe(2);
    r = x(`echo \${x`);
    expect(r.exitCode).toBe(2);
    r = x(`echo ;;`);
    expect(r.stderr).toBe("bash: syntax error near unexpected token `;;'\n");
    r = x(`;`);
    expect(r.stderr).toBe("bash: syntax error near unexpected token `;'\n");
  });
  it('Fuzz: nie JS-Exceptions', () => {
    const bits = ['if', 'then', 'fi', '(', ')', '{', '}', '"', "'", '$(', '`', '[[', ']]', '|', '&&', ';', '<<', '$((', '${', 'echo', 'x', '\n', '=', 'for', 'do', 'done', 'case', 'esac', ';;', '*', '!', '\\'];
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % bits.length;
    for (let n = 0; n < 400; n++) {
      const src = Array.from({ length: 1 + (n % 9) }, () => bits[rnd()]).join(' ');
      const r = x(src);
      expect(r.stderr, src).not.toMatch(/Übungs-Shell|TypeError|undefined is not/);
    }
  });
  it('Endlosschleifen werden abgebrochen', () => {
    let r = x(`while true; do :; done`);
    expect(r.exitCode).toBe(130);
    expect(r.stderr).toContain('Abbruch: zu viele Schritte (Endlosschleife?)');
    r = s(`f() { f; }\nf`);
    expect(r.exitCode).not.toBe(0);
    r = x(`for ((;;)); do :; done`);
    expect(r.exitCode).toBe(130);
    // Shell bleibt danach benutzbar
    const sh = mk();
    sh.exec(`while :; do :; done`);
    expect(sh.exec(`echo ok`).stdout).toBe('ok\n');
  });
  it('riesige Ausgaben werden gekappt', () => {
    const r = x(`while true; do echo aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa; done`);
    expect(r.exitCode).toBe(130);
    expect(r.stdout.length).toBeLessThanOrEqual(1_000_000);
  });
});

describe('Ausführen von Dateien', () => {
  const setup = { files: { 'x.sh': '#!/bin/bash\necho "skript $1 $0"\nexit 5\n' } };
  it('ohne x-Recht: Permission denied', () => {
    const r = x(`./x.sh`, setup);
    expect(r.stderr).toBe('bash: ./x.sh: Permission denied\n');
    expect(r.exitCode).toBe(126);
  });
  it('nach chmod +x lauffähig', () => {
    const r = x(`chmod +x x.sh; ./x.sh arg`, setup);
    expect(r.stdout).toBe('skript arg ./x.sh\n');
    expect(r.exitCode).toBe(5);
    expect(x(`bash x.sh a`, setup).stdout).toBe('skript a x.sh\n');
    expect(x(`sh x.sh a`, setup).stdout).toBe('skript a x.sh\n');
    expect(x(`source x.sh q; echo nie`, setup).stdout).toBe('skript q bash\n');
  });
  it('fehlende Dateien und Verzeichnisse', () => {
    let r = x(`./fehlt.sh`);
    expect(r.stderr).toBe('bash: ./fehlt.sh: No such file or directory\n');
    expect(r.exitCode).toBe(127);
    r = x(`/tmp`);
    expect(r.stderr).toBe('bash: /tmp: Is a directory\n');
    expect(r.exitCode).toBe(126);
    r = x(`bash fehlt.sh`);
    expect(r.stderr).toBe('bash: fehlt.sh: No such file or directory\n');
    expect(r.exitCode).toBe(127);
  });
  it('command not found: interaktiv und im Skript', () => {
    let r = x(`foo`);
    expect(r.stderr).toBe('bash: foo: command not found\n');
    expect(r.exitCode).toBe(127);
    r = s(`echo a\n\nfoo bar\necho $?`);
    expect(r.stderr).toBe('skript.sh: line 3: foo: command not found\n');
    expect(r.stdout).toBe('a\n127\n');
    r = x(`echo hi > t.sh; chmod +x t.sh; ./t.sh`);
    expect(r.stderr).toBe('./t.sh: line 1: hi: command not found\n');
    expect(r.exitCode).toBe(127);
  });
  it('PATH-Suche in ~/.local/bin', () => {
    const sh = mk({ files: { '.local/bin/hallo': '#!/bin/bash\necho hallo welt\n' }, executable: ['.local/bin/hallo'] });
    expect(sh.exec(`hallo`).stdout).toBe('hallo welt\n');
    expect(sh.exec(`which hallo`).stdout).toBe('/home/lernende/.local/bin/hallo\n');
    expect(sh.exec(`type hallo`).stdout).toBe('hallo is /home/lernende/.local/bin/hallo\n');
    expect(sh.exec(`command -v hallo`).stdout).toBe('/home/lernende/.local/bin/hallo\n');
  });
  it('runScript isoliert Variablen und cwd, Dateien bleiben', () => {
    const sh = mk();
    sh.exec(`v=draußen; export E=exp`);
    const r = sh.runScript(`echo "[$v][$E]"; v=drin; cd /tmp; echo neu > /home/lernende/neu.txt; f() { :; }`);
    expect(r.stdout).toBe('[][exp]\n');
    expect(sh.getVar('v')).toBe('draußen');
    expect(sh.cwd).toBe('/home/lernende');
    expect(sh.exec(`cat neu.txt; type f`).stdout).toBe('neu\n');
    expect(sh.runScript('echo $0 $#', { name: 'mein.sh', args: ['1'] }).stdout).toBe('mein.sh 1\n');
  });
  it('source übernimmt Variablen und Funktionen', () => {
    const sh = mk({ files: { 'lib.sh': 'X=aus_lib\nhilfe() { echo "hilfe $1"; }\n' } });
    expect(sh.exec(`source lib.sh; echo $X; hilfe a`).stdout).toBe('aus_lib\nhilfe a\n');
    expect(sh.exec(`. ./lib.sh && echo ok`).stdout).toBe('ok\n');
    const sh2 = mk({ files: { 'a.sh': 'echo "$# $1"\n' } });
    expect(sh2.exec(`set -- x y; source a.sh p; echo $1`).stdout).toBe('1 p\nx\n');
    expect(sh2.exec(`source fehlt.sh`).stderr).toBe('bash: fehlt.sh: No such file or directory\n');
  });
  it('Exportierte Variablen erreichen Kindprozesse', () => {
    const sh = mk({ files: { 'k.sh': 'echo "[$A][$B]"\n' } });
    expect(sh.exec(`A=1; export B=2; bash k.sh`).stdout).toBe('[][2]\n');
    expect(sh.exec(`A=3 bash k.sh`).stdout).toBe('[3][2]\n');
    expect(sh.exec(`export A; bash k.sh`).stdout).toBe('[1][2]\n');
    expect(sh.exec(`export -n A; bash k.sh`).stdout).toBe('[][2]\n');
  });
});
