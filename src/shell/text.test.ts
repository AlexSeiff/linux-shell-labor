import { describe, expect, it } from 'vitest';
import { MiniShell } from './index';

const FILES = {
  'obst.txt': 'Banane\nApfel\nKirsche\nApfel\nBanane\nBanane\n',
  'zahlen.txt': '10\n9\n100\n2\n',
  'app.log':
    '2026-12-15 08:00:01 INFO web: start\n2026-12-15 08:01:00 WARN db: langsam\n2026-12-15 08:02:00 ERROR db: weg\n2026-12-15 08:03:00 INFO auth: ok\n2026-12-15 08:04:00 error web: klein\n',
  'punkte.csv': 'anna;12\nben;7\ncarl;30\n',
  'users.txt': 'root:x:0:0:root:/root:/bin/bash\nlena:x:1000:1000:Lena Berg:/home/lena:/bin/bash\ntom:x:1001:1001:Tom:/home/tom:/bin/zsh\n',
  'access.log': '10.0.0.1 GET /a 200 512\n10.0.0.2 GET /b 404 128\n10.0.0.1 POST /c 200 1024\n10.0.0.3 GET /a 200 256\n10.0.0.1 GET /b 404 128\n',
  'leer.txt': '',
};

function sh() {
  return new MiniShell({ setup: { files: FILES }, now: new Date('2026-12-15T10:00:00Z') });
}
function run(cmd: string, stdin?: string) {
  return sh().exec(cmd, { stdin });
}
const out = (cmd: string, stdin?: string) => run(cmd, stdin).stdout;

describe('grep', () => {
  it('Grundfunktionen', () => {
    expect(out('grep Apfel obst.txt')).toBe('Apfel\nApfel\n');
    expect(out('grep -c Banane obst.txt')).toBe('3\n');
    expect(out('grep -n Kirsche obst.txt')).toBe('3:Kirsche\n');
    expect(out('grep -v Banane obst.txt')).toBe('Apfel\nKirsche\nApfel\n');
    expect(out('grep -ic error app.log')).toBe('2\n');
    expect(out("grep -E 'WARN|ERROR' app.log | wc -l")).toBe('2\n');
    expect(out("grep -c 'WARN|ERROR' app.log")).toBe('0\n');
    expect(out("grep -c 'WARN\\|ERROR' app.log")).toBe('2\n');
  });
  it('Exit-Codes und Fehler', () => {
    expect(run('grep -q Apfel obst.txt').exitCode).toBe(0);
    expect(run('grep -q Mango obst.txt').exitCode).toBe(1);
    const r = run('grep x fehlt.txt');
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toBe('grep: fehlt.txt: No such file or directory\n');
    expect(run('grep').exitCode).toBe(2);
  });
  it('mehrere Dateien, -l, -h, -o, -w, -x', () => {
    expect(out('grep Apfel obst.txt zahlen.txt')).toBe('obst.txt:Apfel\nobst.txt:Apfel\n');
    expect(out('grep -l 10 obst.txt zahlen.txt')).toBe('zahlen.txt\n');
    expect(out('grep -h Apfel obst.txt zahlen.txt')).toBe('Apfel\nApfel\n');
    expect(out("grep -o '[0-9]*' zahlen.txt")).toBe('10\n9\n100\n2\n');
    expect(out('grep -w 10 zahlen.txt')).toBe('10\n');
    expect(out('grep -x 10 zahlen.txt')).toBe('10\n');
    expect(out("grep -oE '[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+' access.log | sort -u")).toBe('10.0.0.1\n10.0.0.2\n10.0.0.3\n');
  });
  it('Kontext und stdin', () => {
    expect(out('grep -A1 Kirsche obst.txt')).toBe('Kirsche\nApfel\n');
    expect(out('grep -B1 Kirsche obst.txt')).toBe('Apfel\nKirsche\n');
    expect(out('grep -m1 Banane obst.txt')).toBe('Banane\n');
    expect(out('grep b', 'abc\nxyz\n')).toBe('abc\n');
    expect(out("grep -e Apfel -e Kirsche obst.txt")).toBe('Apfel\nKirsche\nApfel\n');
  });
  it('rekursiv', () => {
    const s = sh();
    s.exec('mkdir -p d/u && echo treffer > d/a.txt && echo nix > d/u/b.txt && echo treffer > d/u/c.txt');
    expect(s.exec('grep -r treffer d').stdout).toBe('d/a.txt:treffer\nd/u/c.txt:treffer\n');
    expect(s.exec('grep -rl treffer d').stdout).toBe('d/a.txt\nd/u/c.txt\n');
    expect(s.exec('grep x d').stderr).toBe('grep: d: Is a directory\n');
  });
});

describe('sort / uniq', () => {
  it('sort', () => {
    expect(out('sort zahlen.txt')).toBe('10\n100\n2\n9\n');
    expect(out('sort -n zahlen.txt')).toBe('2\n9\n10\n100\n');
    expect(out('sort -rn zahlen.txt')).toBe('100\n10\n9\n2\n');
    expect(out('sort -u obst.txt')).toBe('Apfel\nBanane\nKirsche\n');
    expect(out("sort -t';' -k2 -n punkte.csv")).toBe('ben;7\nanna;12\ncarl;30\n');
    expect(out("sort -t';' -k2,2nr punkte.csv")).toBe('carl;30\nanna;12\nben;7\n');
    expect(out('sort -k4,4 -k5,5n access.log | head -n 2')).toBe('10.0.0.3 GET /a 200 256\n10.0.0.1 GET /a 200 512\n');
    expect(out('sort -t: -k3 -n users.txt | cut -d: -f1')).toBe('root\nlena\ntom\n');
    expect(out('sort -f', 'b\nA\na\nB\n')).toBe('A\na\nB\nb\n');
    expect(out('sort -h', '1K\n512\n2M\n')).toBe('512\n1K\n2M\n');
  });
  it('sort -o, -c', () => {
    const s = sh();
    s.exec('sort -o sortiert.txt obst.txt');
    expect(s.fs.read('/home/lernende/sortiert.txt')).toBe('Apfel\nApfel\nBanane\nBanane\nBanane\nKirsche\n');
    expect(s.exec('sort -c obst.txt').exitCode).toBe(1);
    expect(s.exec('sort -c sortiert.txt').exitCode).toBe(0);
  });
  it('uniq', () => {
    expect(out('sort obst.txt | uniq -c')).toBe('      2 Apfel\n      3 Banane\n      1 Kirsche\n');
    expect(out('sort obst.txt | uniq -c | sort -rn | head -n 1')).toBe('      3 Banane\n');
    expect(out('uniq -c', 'a\nb\na\na\n')).toBe('      1 a\n      1 b\n      2 a\n');
    expect(out('sort obst.txt | uniq -d')).toBe('Apfel\nBanane\n');
    expect(out('sort obst.txt | uniq -u')).toBe('Kirsche\n');
    expect(out('uniq -i', 'a\nA\nb\n')).toBe('a\nb\n');
  });
  it('Top-N-Kette mit awk', () => {
    expect(out("awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -n 2")).toBe('      3 10.0.0.1\n      1 10.0.0.3\n');
  });
});

describe('wc, head, tail, cut, tr', () => {
  it('wc-Formatierung wie GNU', () => {
    expect(out('wc -l obst.txt')).toBe('6 obst.txt\n');
    expect(out('wc -l < obst.txt')).toBe('6\n');
    expect(out('wc obst.txt')).toBe(' 6  6 41 obst.txt\n');
    expect(out('wc -l obst.txt zahlen.txt')).toBe(' 6 obst.txt\n 4 zahlen.txt\n10 total\n');
    expect(out('wc', 'eins zwei\n')).toBe('      1       2      10\n');
    expect(out('wc -w <<< "eins zwei drei"')).toBe('3\n');
    expect(out('wc -c leer.txt')).toBe('0 leer.txt\n');
  });
  it('head/tail', () => {
    expect(out('head -n 2 obst.txt')).toBe('Banane\nApfel\n');
    expect(out('head -2 obst.txt')).toBe('Banane\nApfel\n');
    expect(out('head -n -4 obst.txt')).toBe('Banane\nApfel\n');
    expect(out('tail -n 2 obst.txt')).toBe('Banane\nBanane\n');
    expect(out('tail -n +5 obst.txt')).toBe('Banane\nBanane\n');
    expect(out('seq 10 | head -n 4 | tail -n 2')).toBe('3\n4\n');
    expect(out('head -c 3 obst.txt')).toBe('Ban');
    expect(out('head -n 1 obst.txt zahlen.txt')).toBe('==> obst.txt <==\nBanane\n\n==> zahlen.txt <==\n10\n');
    expect(run('head -n x obst.txt').stderr).toBe("head: invalid number of lines: ‘x’\n");
  });
  it('cut', () => {
    expect(out('cut -d: -f1 users.txt')).toBe('root\nlena\ntom\n');
    expect(out('cut -d: -f1,7 users.txt')).toBe('root:/bin/bash\nlena:/bin/bash\ntom:/bin/zsh\n');
    expect(out('cut -d: -f6- users.txt | head -n 1')).toBe('/root:/bin/bash\n');
    expect(out('cut -c1-3 obst.txt | head -n 2')).toBe('Ban\nApf\n');
    expect(out("cut -d';' -f2 punkte.csv")).toBe('12\n7\n30\n');
    expect(out('cut -d, -f2', 'a,b\nohne\n')).toBe('b\nohne\n');
    expect(out('cut -s -d, -f2', 'a,b\nohne\n')).toBe('b\n');
    expect(out('cut -d: -f1 --output-delimiter=- -f1,3 users.txt | head -n 1')).toBe('root-0\n');
    const r = run('cut -d: users.txt');
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain('you must specify a list of bytes, characters, or fields');
  });
  it('tr', () => {
    expect(out("tr 'a-z' 'A-Z'", 'hallo welt\n')).toBe('HALLO WELT\n');
    expect(out("tr '[:lower:]' '[:upper:]'", 'abc\n')).toBe('ABC\n');
    expect(out("tr ',' '\\n'", 'a,b,c\n')).toBe('a\nb\nc\n');
    expect(out('tr -d 0-9', 'a1b2c3\n')).toBe('abc\n');
    expect(out("tr -s ' '", 'a    b  c\n')).toBe('a b c\n');
    expect(out('tr -cd a-z', 'Hal-lo 1!\n')).toBe('allo');
    expect(out('tr abc x', 'abcd\n')).toBe('xxxd\n');
    expect(run('tr a').stderr).toContain('missing operand after');
  });
});

describe('sed', () => {
  it('s-Befehl', () => {
    expect(out("sed 's/a/b/'", 'aaa\n')).toBe('baa\n');
    expect(out("sed 's/a/b/g'", 'aaa\n')).toBe('bbb\n');
    expect(out("sed 's/a/b/2'", 'aaa\n')).toBe('aba\n');
    expect(out("sed 's/a/b/2g'", 'aaaa\n')).toBe('abbb\n');
    expect(out("sed 's/[0-9]\\+/<&>/g'", 'a12b3\n')).toBe('a<12>b<3>\n');
    expect(out("sed -E 's/([a-z]+) ([a-z]+)/\\2 \\1/'", 'hallo welt\n')).toBe('welt hallo\n');
    expect(out("sed 's|/|:|g'", '/a/b\n')).toBe(':a:b\n');
    expect(out("sed 's/hallo/HI/I'", 'HaLLo\n')).toBe('HI\n');
    expect(out("sed 's/x/\\n/'", 'axb\n')).toBe('a\nb\n');
  });
  it('Adressen, p/d/q, -n', () => {
    expect(out("sed -n '2p' obst.txt")).toBe('Apfel\n');
    expect(out("sed '2d' zahlen.txt")).toBe('10\n100\n2\n');
    expect(out("sed '$d' zahlen.txt")).toBe('10\n9\n100\n');
    expect(out("sed '/Banane/d' obst.txt")).toBe('Apfel\nKirsche\nApfel\n');
    expect(out("sed -n '/Apfel/p' obst.txt")).toBe('Apfel\nApfel\n');
    expect(out("sed -n '2,3p' obst.txt")).toBe('Apfel\nKirsche\n');
    expect(out("sed '2q' obst.txt")).toBe('Banane\nApfel\n');
    expect(out("sed '/Kirsche/,$d' obst.txt")).toBe('Banane\nApfel\n');
    expect(out("sed '/Apfel/!d' obst.txt")).toBe('Apfel\nApfel\n');
    expect(out("sed -n '$=' obst.txt")).toBe('6\n');
    expect(out("sed -e 's/a/A/' -e 's/b/B/'", 'ab\n')).toBe('AB\n');
    expect(out("sed 's/a/A/; s/b/B/'", 'ab\n')).toBe('AB\n');
    expect(out("sed '1~2d'", '1\n2\n3\n4\n')).toBe('2\n4\n');
  });
  it('a/i/c/y und Blöcke', () => {
    expect(out("sed '1i Kopf'", 'x\n')).toBe('Kopf\nx\n');
    expect(out("sed '$a Ende'", 'x\n')).toBe('x\nEnde\n');
    expect(out("sed '2c neu'", 'a\nb\nc\n')).toBe('a\nneu\nc\n');
    expect(out("sed 'y/abc/xyz/'", 'aabbcc\n')).toBe('xxyyzz\n');
    expect(out("sed -n '/b/{s/b/B/;p}'", 'a\nb\n')).toBe('B\n');
  });
  it('-i und Fehler', () => {
    const s = sh();
    s.exec("sed -i 's/Apfel/Birne/g' obst.txt");
    expect(s.fs.read('/home/lernende/obst.txt')).toContain('Birne');
    expect(s.fs.read('/home/lernende/obst.txt')).not.toContain('Apfel');
    const r = run("sed 's/a/b' obst.txt");
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain("unterminated `s' command");
    expect(run("sed 'k' obst.txt").stderr).toContain('unknown command');
    expect(run('sed p fehlt.txt').stderr).toBe("sed: can't read fehlt.txt: No such file or directory\n");
  });
  it('letzte Zeile ohne Zeilenumbruch bleibt so', () => {
    expect(out("sed 's/a/b/'", 'a\na')).toBe('b\nb');
  });
});

describe('awk', () => {
  it('Felder und Trenner', () => {
    expect(out("awk '{print $1}' access.log | head -n 2")).toBe('10.0.0.1\n10.0.0.2\n');
    expect(out("awk -F: '{print $1, $7}' users.txt")).toBe('root /bin/bash\nlena /bin/bash\ntom /bin/zsh\n');
    expect(out("awk -F';' '{print $2}' punkte.csv")).toBe('12\n7\n30\n');
    expect(out("echo 'rot   gruen' | awk '{print $2}'")).toBe('gruen\n');
    expect(out("awk '{print NR\": \"$0}' zahlen.txt | head -n 2")).toBe('1: 10\n2: 9\n');
    expect(out("awk '{print $NF}' access.log | head -n 1")).toBe('512\n');
    expect(out("awk '{print NF}'", 'a b c\n\n')).toBe('3\n0\n');
    expect(out("awk 'BEGIN{OFS=\"-\"} {$1=$1; print}'", 'a b c\n')).toBe('a-b-c\n');
  });
  it('Summen, Bedingungen, Muster', () => {
    expect(out("awk '{ s += $5 } END { print s }' access.log")).toBe('2048\n');
    expect(out("awk '$4 == 404 {print $3}' access.log")).toBe('/b\n/b\n');
    expect(out("awk '$5 > 500' access.log")).toBe('10.0.0.1 GET /a 200 512\n10.0.0.1 POST /c 200 1024\n');
    expect(out("awk '/POST/' access.log")).toBe('10.0.0.1 POST /c 200 1024\n');
    expect(out("awk 'NR==2' obst.txt")).toBe('Apfel\n');
    expect(out("awk 'NR>1 && NR<4' obst.txt")).toBe('Apfel\nKirsche\n');
    expect(out("awk -F: '$3 >= 1000 {print $1}' users.txt")).toBe('lena\ntom\n');
    expect(out("awk 'END {print NR}' obst.txt")).toBe('6\n');
    expect(out("awk '{n++} END {print n+0}' leer.txt")).toBe('0\n');
    expect(out("awk '{ s += $1 } END { print s / NR }' zahlen.txt")).toBe('30.25\n');
  });
  it('Arrays und for-in, printf', () => {
    expect(out("awk '{c[$1]++} END {for (k in c) print k, c[k]}' access.log | sort")).toBe('10.0.0.1 3\n10.0.0.2 1\n10.0.0.3 1\n');
    expect(out("awk -F';' '{printf \"%-5s|%4d\\n\", $1, $2}' punkte.csv")).toBe('anna |  12\nben  |   7\ncarl |  30\n');
    expect(out("awk 'BEGIN { printf \"%.2f\\n\", 10/3 }'")).toBe('3.33\n');
    expect(out("awk 'BEGIN { print 10/4, 2^10, 7%3 }'")).toBe('2.5 1024 1\n');
    expect(out("awk 'BEGIN { x = 1/3; print x }'")).toBe('0.333333\n');
  });
  it('Funktionen und Kontrollfluss', () => {
    expect(out("awk '{print length($0)}'", 'abc\n')).toBe('3\n');
    expect(out("awk '{print toupper($1), substr($2, 2, 3)}'", 'abc defgh\n')).toBe('ABC efg\n');
    expect(out("awk '{n = split($0, a, \",\"); print n, a[2]}'", 'x,y,z\n')).toBe('3 y\n');
    expect(out("awk '{gsub(/a/, \"o\"); print}'", 'banana\n')).toBe('bonono\n');
    expect(out("awk '{sub(/a/, \"[&]\"); print}'", 'banana\n')).toBe('b[a]nana\n');
    expect(out("awk '{ if ($1 > 5) print \"gross\"; else print \"klein\" }'", '3\n9\n')).toBe('klein\ngross\n');
    expect(out("awk 'BEGIN { for (i = 1; i <= 3; i++) print i }'")).toBe('1\n2\n3\n');
    expect(out("awk 'BEGIN { i = 0; while (i < 2) { print i; i++ } }'")).toBe('0\n1\n');
    expect(out("awk '/b/ {next} {print}'", 'a\nb\nc\n')).toBe('a\nc\n');
    expect(out("awk '{print; exit}'", 'a\nb\n')).toBe('a\n');
    expect(out("awk 'function dbl(x) { return x*2 } { print dbl($1) }'", '21\n')).toBe('42\n');
    expect(out("awk -v n=3 'BEGIN { print n * 2 }'")).toBe('6\n');
    expect(out("awk '$1 ~ /^b/'", 'apfel\nbirne\n')).toBe('birne\n');
    expect(out("awk '!seen[$0]++'", 'a\nb\na\n')).toBe('a\nb\n');
    expect(out("awk '/start/,/stop/'", 'x\nstart\ny\nstop\nz\n')).toBe('start\ny\nstop\n');
  });
  it('Vergleich Zahl/Text wie awk', () => {
    expect(out("awk '$1 < $2 {print \"ja\"}'", '9 10\n')).toBe('ja\n');
    expect(out("awk '$1 < $2 {print \"ja\"}'", 'b a\n')).toBe('');
    expect(out("awk '{ if ($1 == 1.0) print \"gleich\" }'", '1\n')).toBe('gleich\n');
  });
  it('Ausgabe in Datei und Fehler', () => {
    const s = sh();
    s.exec("awk '{print $1 > \"ips.txt\"}' access.log");
    expect(s.fs.read('/home/lernende/ips.txt').split('\n').length).toBe(6);
    const r = run("awk '{print $1' obst.txt");
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toContain('syntax error');
    expect(run("awk 'BEGIN{print 1/0}'").stderr).toContain('division by zero');
    expect(run("awk '{print}' fehlt.txt").exitCode).toBe(2);
  });
});

describe('weitere Werkzeuge', () => {
  it('seq', () => {
    expect(out('seq 3')).toBe('1\n2\n3\n');
    expect(out('seq 2 5')).toBe('2\n3\n4\n5\n');
    expect(out('seq 0 5 20')).toBe('0\n5\n10\n15\n20\n');
    expect(out('seq 5 -2 1')).toBe('5\n3\n1\n');
    expect(out('seq -s, 3')).toBe('1,2,3\n');
    expect(out('seq -w 8 10')).toBe('08\n09\n10\n');
    expect(out('seq 1 0.5 2')).toBe('1.0\n1.5\n2.0\n');
  });
  it('date (feste Zeit)', () => {
    expect(out('date +%F')).toBe('2026-12-15\n');
    expect(out("date '+%Y%m%d-%H%M'")).toBe('20261215-1000\n');
    expect(out('date +%A')).toBe('Tuesday\n');
    expect(out('date')).toBe('Tue Dec 15 10:00:00 UTC 2026\n');
  });
  it('tee, xargs, nl, paste, rev, basename', () => {
    const s = sh();
    expect(s.exec('grep Apfel obst.txt | tee kopie.txt | wc -l').stdout).toBe('2\n');
    expect(s.fs.read('/home/lernende/kopie.txt')).toBe('Apfel\nApfel\n');
    expect(out('echo a b c | xargs -n 1 echo x')).toBe('x a\nx b\nx c\n');
    expect(out('printf "obst.txt\\nzahlen.txt\\n" | xargs wc -l')).toBe(' 6 obst.txt\n 4 zahlen.txt\n10 total\n');
    expect(out("echo eins | xargs -I{} echo '[{}]'")).toBe('[eins]\n');
    expect(out('nl zahlen.txt | head -n 1')).toBe('     1\t10\n');
    expect(out('paste -sd+ zahlen.txt')).toBe('10+9+100+2\n');
    expect(out('paste -sd+ zahlen.txt | bc 2>/dev/null; echo $?')).toBe('127\n');
    expect(out('rev', 'abc\n')).toBe('cba\n');
    expect(out('basename /a/b/datei.txt .txt')).toBe('datei\n');
    expect(out('dirname /a/b/datei.txt')).toBe('/a/b\n');
  });
});
