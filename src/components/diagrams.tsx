import type { ReactNode } from 'react';
import type { DiagramName } from '../content/types';

const C = {
  ink: '#1c1c1e',
  muted: '#5f6368',
  line: '#cfccc2',
  accent: '#0f766e',
  accentSoft: '#e0f2ef',
  ok: '#15803d',
  okSoft: '#dcfce7',
  err: '#b91c1c',
  errSoft: '#fee2e2',
  info: '#2563eb',
  infoSoft: '#e8effd',
  warn: '#b45309',
  warnSoft: '#fef3c7',
  term: '#1b1d27',
  green: '#7ee2c8',
};
const mono = 'ui-monospace, Consolas, monospace';
const sans = 'system-ui, sans-serif';

function Arrows() {
  return (
    <defs>
      {(['accent', 'err', 'info', 'muted', 'ok'] as const).map((k) => (
        <marker key={k} id={`ah-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={C[k]} />
        </marker>
      ))}
    </defs>
  );
}

function Streams() {
  return (
    <svg viewBox="0 0 720 220" role="img" aria-label="Ein Prozess mit den Kanälen stdin, stdout und stderr">
      <Arrows />
      <rect x="20" y="85" width="130" height="50" rx="10" fill={C.infoSoft} stroke={C.info} />
      <text x="85" y="115" textAnchor="middle" fontFamily={sans} fontSize="14">⌨️ Tastatur / Datei</text>
      <line x1="150" y1="110" x2="266" y2="110" stroke={C.info} strokeWidth="2.5" markerEnd="url(#ah-info)" />
      <text x="208" y="98" textAnchor="middle" fontFamily={mono} fontSize="13" fill={C.info}>0 · stdin</text>
      <rect x="270" y="70" width="180" height="80" rx="14" fill={C.term} />
      <text x="360" y="106" textAnchor="middle" fontFamily={mono} fontSize="16" fill={C.green}>Prozess</text>
      <text x="360" y="128" textAnchor="middle" fontFamily={mono} fontSize="12" fill="#8c91a6">z. B. dein Skript</text>
      <path d="M450 95 C 500 95, 510 50, 566 50" fill="none" stroke={C.accent} strokeWidth="2.5" markerEnd="url(#ah-accent)" />
      <text x="488" y="48" textAnchor="middle" fontFamily={mono} fontSize="13" fill={C.accent}>1 · stdout</text>
      <path d="M450 125 C 500 125, 510 170, 566 170" fill="none" stroke={C.err} strokeWidth="2.5" markerEnd="url(#ah-err)" />
      <text x="488" y="186" textAnchor="middle" fontFamily={mono} fontSize="13" fill={C.err}>2 · stderr</text>
      <rect x="570" y="25" width="135" height="50" rx="10" fill={C.accentSoft} stroke={C.accent} />
      <text x="637" y="55" textAnchor="middle" fontFamily={sans} fontSize="14">🖥 normale Ausgabe</text>
      <rect x="570" y="145" width="135" height="50" rx="10" fill={C.errSoft} stroke={C.err} />
      <text x="637" y="175" textAnchor="middle" fontFamily={sans} fontSize="14">🖥 Fehlermeldungen</text>
    </svg>
  );
}

function SubshellVsSource() {
  return (
    <div className="dg-two">
      <div className="dg-proc">
        <div className="dg-label">./skript.sh · bash skript.sh</div>
        <div className="dg-line">Deine Shell · PWD=~ · name=leer</div>
        <div className="dg-inner child">
          <div className="dg-tag">Kind-Prozess (neue Shell)</div>
          <div className="dg-line">cd /tmp → PWD=/tmp</div>
          <div className="dg-line">name="Alex"</div>
        </div>
        <div className="dg-after">⟵ danach: PWD=~ · name=leer</div>
        <p>Das Skript bekommt eine <b>Kopie</b> der exportierten Variablen. Seine Änderungen verschwinden mit dem Kind-Prozess.</p>
      </div>
      <div className="dg-proc">
        <div className="dg-label">source skript.sh · . skript.sh</div>
        <div className="dg-line">Deine Shell · PWD=~ · name=leer</div>
        <div className="dg-inner same">
          <div className="dg-tag">läuft direkt in deiner Shell</div>
          <div className="dg-line">cd /tmp → PWD=/tmp</div>
          <div className="dg-line">name="Alex"</div>
        </div>
        <div className="dg-after hot">⟵ danach: PWD=/tmp · name=Alex</div>
        <p>Kein neuer Prozess: Änderungen bleiben in deiner Sitzung. So lädt man Konfigurationen wie <code>~/.bashrc</code>.</p>
      </div>
    </div>
  );
}

function Permissions() {
  const groups = [
    { who: 'Besitzer (u)', bits: 'rwx', color: C.accent, sum: '4+2+1 = 7' },
    { who: 'Gruppe (g)', bits: 'r-x', color: C.info, sum: '4+0+1 = 5' },
    { who: 'Andere (o)', bits: 'r--', color: C.warn, sum: '4+0+0 = 4' },
  ];
  return (
    <div className="dg-perm">
      <div className="dg-perm-row">
        <div className="dg-perm-cell type">
          <div className="bits">-</div>
          <div className="who">Typ</div>
          <div className="sum">- Datei · d Ordner</div>
        </div>
        {groups.map((g) => (
          <div className="dg-perm-cell" key={g.who} style={{ borderColor: g.color }}>
            <div className="bits" style={{ color: g.color }}>
              {g.bits.split('').map((b, i) => (
                <span key={i} className={b === '-' ? 'off' : ''}>{b}</span>
              ))}
            </div>
            <div className="who">{g.who}</div>
            <div className="sum">{g.sum}</div>
          </div>
        ))}
      </div>
      <div className="dg-perm-legend">
        <span><b>r</b> lesen = 4</span>
        <span><b>w</b> schreiben = 2</span>
        <span><b>x</b> ausführen = 1</span>
        <span className="res">-rwxr-xr-- ⇒ <code>chmod 754</code></span>
      </div>
    </div>
  );
}

function ExitCodes() {
  return (
    <div className="dg-exit">
      <div className="dg-exit-boxes">
        <div className="box ok"><div className="n">0</div><div>Erfolg</div></div>
        <div className="box bad"><div className="n">1–255</div><div>Fehler – die Zahl sagt, welcher</div></div>
      </div>
      <div className="dg-exit-rows">
        <div className="row">
          <code>befehl1</code>
          <span className="op ok">&amp;&amp;</span>
          <code>befehl2</code>
          <span className="txt">befehl2 läuft nur, wenn befehl1 <b>erfolgreich</b> war (Exit 0)</span>
        </div>
        <div className="row">
          <code>befehl1</code>
          <span className="op bad">||</span>
          <code>befehl2</code>
          <span className="txt">befehl2 läuft nur, wenn befehl1 <b>fehlgeschlagen</b> ist (Exit ≠ 0)</span>
        </div>
        <div className="row">
          <code>befehl</code>
          <span className="op">;</span>
          <code>echo $?</code>
          <span className="txt"><code>$?</code> enthält den Exit-Code des letzten Befehls</span>
        </div>
      </div>
    </div>
  );
}

function Box({ x, y, w, h, fill, stroke, children, rx = 10 }: { x: number; y: number; w: number; h: number; fill: string; stroke?: string; children: ReactNode; rx?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke={stroke ?? 'none'} strokeWidth="1.5" />
      <text x={x + w / 2} y={y + h / 2 + 5} textAnchor="middle" fontFamily={mono} fontSize="14" fill={fill === C.term ? C.green : C.ink}>
        {children}
      </text>
    </g>
  );
}

function Diamond({ cx, cy, w, h, label }: { cx: number; cy: number; w: number; h: number; label: string }) {
  return (
    <g>
      <path d={`M${cx} ${cy - h / 2} L${cx + w / 2} ${cy} L${cx} ${cy + h / 2} L${cx - w / 2} ${cy} Z`} fill={C.infoSoft} stroke={C.info} strokeWidth="1.5" />
      <text x={cx} y={cy + 5} textAnchor="middle" fontFamily={mono} fontSize="13.5" fill={C.info} fontWeight="600">{label}</text>
    </g>
  );
}

function Label({ x, y, text, color }: { x: number; y: number; text: string; color: string }) {
  return <text x={x} y={y} fontFamily={sans} fontSize="13" fontWeight="700" fill={color}>{text}</text>;
}

function IfFlow() {
  return (
    <svg viewBox="0 0 720 380" role="img" aria-label="Ablauf von if, elif und else">
      <Arrows />
      <Box x={290} y={10} w={140} h={38} fill={C.term}>if …</Box>
      <line x1="360" y1="48" x2="360" y2="68" stroke={C.muted} strokeWidth="2" markerEnd="url(#ah-muted)" />
      <Diamond cx={360} cy={110} w={230} h={80} label="Bedingung 1?" />
      <line x1="245" y1="110" x2="130" y2="110" stroke={C.ok} strokeWidth="2" />
      <line x1="130" y1="110" x2="130" y2="168" stroke={C.ok} strokeWidth="2" markerEnd="url(#ah-ok)" />
      <Label x={170} y={100} text="Exit 0 · wahr" color={C.ok} />
      <Box x={40} y={172} w={180} h={42} fill={C.okSoft} stroke={C.ok}>then-Zweig</Box>
      <line x1="360" y1="150" x2="360" y2="188" stroke={C.err} strokeWidth="2" markerEnd="url(#ah-err)" />
      <Label x={370} y={175} text="falsch" color={C.err} />
      <Diamond cx={360} cy={230} w={230} h={80} label="elif Bedingung 2?" />
      <line x1="475" y1="230" x2="590" y2="230" stroke={C.ok} strokeWidth="2" />
      <line x1="590" y1="230" x2="590" y2="268" stroke={C.ok} strokeWidth="2" markerEnd="url(#ah-ok)" />
      <Label x={490} y={220} text="wahr" color={C.ok} />
      <Box x={500} y={272} w={180} h={42} fill={C.okSoft} stroke={C.ok}>elif-Zweig</Box>
      <line x1="360" y1="270" x2="360" y2="290" stroke={C.err} strokeWidth="2" markerEnd="url(#ah-err)" />
      <Label x={370} y={284} text="falsch" color={C.err} />
      <Box x={290} y={294} w={140} h={40} fill={C.warnSoft} stroke={C.warn}>else-Zweig</Box>
      <Box x={290} y={350} w={140} h={28} fill={C.term} rx={8}>fi → weiter</Box>
      <path d="M130 214 L130 364 L286 364" fill="none" stroke={C.muted} strokeWidth="1.5" strokeDasharray="5 4" markerEnd="url(#ah-muted)" />
      <path d="M590 314 L590 364 L434 364" fill="none" stroke={C.muted} strokeWidth="1.5" strokeDasharray="5 4" markerEnd="url(#ah-muted)" />
      <line x1="360" y1="334" x2="360" y2="348" stroke={C.muted} strokeWidth="1.5" strokeDasharray="5 4" />
    </svg>
  );
}

function LoopFlow() {
  return (
    <svg viewBox="0 0 720 330" role="img" aria-label="Ablauf einer Schleife">
      <Arrows />
      <Box x={270} y={10} w={180} h={38} fill={C.term}>for / while</Box>
      <line x1="360" y1="48" x2="360" y2="74" stroke={C.muted} strokeWidth="2" markerEnd="url(#ah-muted)" />
      <Diamond cx={360} cy={120} w={300} h={86} label="noch ein Element? / wahr?" />
      <line x1="360" y1="163" x2="360" y2="196" stroke={C.ok} strokeWidth="2" markerEnd="url(#ah-ok)" />
      <Label x={370} y={186} text="ja" color={C.ok} />
      <Box x={250} y={200} w={220} h={46} fill={C.okSoft} stroke={C.ok}>Schleifenkörper</Box>
      <text x={360} y={268} textAnchor="middle" fontFamily={sans} fontSize="13" fill={C.muted}>do … done</text>
      <path d="M250 223 L120 223 L120 120 L206 120" fill="none" stroke={C.accent} strokeWidth="2.5" markerEnd="url(#ah-accent)" />
      <Label x={40} y={175} text="nächster" color={C.accent} />
      <Label x={40} y={192} text="Durchlauf" color={C.accent} />
      <line x1="510" y1="120" x2="600" y2="120" stroke={C.err} strokeWidth="2" />
      <line x1="600" y1="120" x2="600" y2="276" stroke={C.err} strokeWidth="2" markerEnd="url(#ah-err)" />
      <Label x={525} y={110} text="nein" color={C.err} />
      <Box x={520} y={280} w={170} h={40} fill={C.term}>nach done weiter</Box>
      <text x={360} y={300} textAnchor="middle" fontFamily={sans} fontSize="13" fill={C.muted}>break springt sofort hierher →</text>
      <text x={160} y={300} textAnchor="middle" fontFamily={sans} fontSize="13" fill={C.muted}>continue: zurück zur Prüfung</text>
    </svg>
  );
}

function Redirects() {
  const rows: { op: string; desc: string; ch: ('1' | '2')[]; target: string; append?: boolean }[] = [
    { op: 'cmd > datei', desc: 'stdout in Datei, vorher leeren', ch: ['1'], target: 'datei' },
    { op: 'cmd >> datei', desc: 'stdout ans Ende anhängen', ch: ['1'], target: 'datei', append: true },
    { op: 'cmd 2> fehler.log', desc: 'nur stderr in Datei', ch: ['2'], target: 'fehler.log' },
    { op: 'cmd > alles.log 2>&1', desc: 'stderr dorthin, wohin stdout zeigt', ch: ['1', '2'], target: 'alles.log' },
    { op: 'cmd > /dev/null', desc: 'Ausgabe wegwerfen', ch: ['1'], target: '🗑 /dev/null' },
    { op: 'cmd < eingabe.txt', desc: 'stdin aus Datei lesen', ch: [], target: 'eingabe.txt' },
  ];
  return (
    <div className="dg-redir">
      {rows.map((r) => (
        <div className="dg-redir-row" key={r.op}>
          <code className="op">{r.op}</code>
          <div className="flowline">
            {r.ch.length === 0 ? (
              <span className="ch in">0 stdin ⟵</span>
            ) : (
              r.ch.map((c) => (
                <span key={c} className={`ch ${c === '1' ? 'out' : 'err'}`}>
                  {c === '1' ? '1 stdout' : '2 stderr'} {r.append ? '⟹+' : '⟹'}
                </span>
              ))
            )}
          </div>
          <span className="target">📄 {r.target}</span>
          <span className="desc">{r.desc}</span>
        </div>
      ))}
    </div>
  );
}

function Quoting() {
  return (
    <div className="dg-quote">
      <div className="dg-quote-setup"><code>datei="mein bericht.txt"</code> · danach <code>ls -l …</code></div>
      <div className="dg-quote-grid">
        <div className="q good">
          <div className="h">"$datei"</div>
          <div className="res">
            <span className="arg">mein bericht.txt</span>
          </div>
          <p>✅ ersetzt, bleibt <b>ein</b> Argument</p>
        </div>
        <div className="q neutral">
          <div className="h">'$datei'</div>
          <div className="res">
            <span className="arg">$datei</span>
          </div>
          <p>🔒 keine Ersetzung, wörtlich</p>
        </div>
        <div className="q bad">
          <div className="h">$datei</div>
          <div className="res">
            <span className="arg">mein</span>
            <span className="arg">bericht.txt</span>
          </div>
          <p>⚠️ an Leerzeichen <b>zerlegt</b>: zwei Argumente</p>
        </div>
      </div>
    </div>
  );
}

function PathLookup() {
  const dirs: { d: string; state: 'miss' | 'hit' | 'skip' }[] = [
    { d: '~/.local/bin', state: 'miss' },
    { d: '/usr/local/bin', state: 'miss' },
    { d: '/usr/bin', state: 'hit' },
    { d: '/bin', state: 'skip' },
  ];
  const label = { miss: '✗ nicht da', hit: '✓ gefunden & ausführbar → starten', skip: '– wird nicht mehr durchsucht' };
  return (
    <div className="dg-path">
      <div className="dg-path-cmd"><span className="p">$</span> grep</div>
      <div className="dg-path-steps">
        <div className="st">1 · Alias, Funktion oder eingebauter Befehl? <span className="no">nein</span></div>
        <div className="st">2 · Enthält der Name einen <code>/</code>? <span className="no">nein</span> → <code>$PATH</code> durchsuchen, von links nach rechts:</div>
      </div>
      <div className="dg-path-dirs">
        {dirs.map((x, i) => (
          <div key={x.d} className={`dir ${x.state}`} style={{ animationDelay: `${i * 0.15}s` }}>
            <code>{x.d}/grep</code>
            <span>{label[x.state]}</span>
          </div>
        ))}
      </div>
      <div className="dg-path-foot">
        Der erste Treffer gewinnt. Legst du ein eigenes Skript nach <code>~/.local/bin</code>, steht es ganz vorn. Findet die Shell nichts: <code>bash: name: command not found</code> (Exit-Code 127)
      </div>
    </div>
  );
}

function FsHierarchy() {
  const items = [
    { d: '/', t: 'Wurzel – alles hängt hier dran' },
    { d: '/bin, /usr/bin', t: 'Programme wie ls, cat, grep' },
    { d: '/etc', t: 'Konfigurationsdateien (passwd, hostname …)' },
    { d: '/home/lernende', t: 'Dein Home-Verzeichnis = ~' },
    { d: '/tmp', t: 'Temporäre Dateien, wird regelmäßig geleert' },
    { d: '/var/log', t: 'Logdateien, z. B. syslog' },
    { d: '/root', t: 'Home des Administrators root' },
    { d: '/dev', t: 'Geräte, z. B. /dev/null' },
  ];
  return (
    <div className="dg-fh">
      <div className="root">/</div>
      <div className="dg-fh-grid">
        {items.slice(1).map((i) => (
          <div className="item" key={i.d}>
            <code>{i.d}</code>
            <span>{i.t}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FunctionCall() {
  return (
    <div className="dg-fn">
      <div className="col">
        <div className="hd">Aufruf</div>
        <pre className="code">gruss "Anna" 3</pre>
        <div className="args">
          <span><b>$1</b> = Anna</span>
          <span><b>$2</b> = 3</span>
          <span><b>$#</b> = 2</span>
        </div>
      </div>
      <div className="arrow">⟶</div>
      <div className="col">
        <div className="hd">Funktion</div>
        <pre className="code">{`gruss() {
    local name="$1"
    echo "Hallo $name"
    return 0
}`}</pre>
      </div>
      <div className="arrow">⟶</div>
      <div className="col">
        <div className="hd">Zurück kommt</div>
        <div className="ret out"><b>Ausgabe</b> (stdout)<br /><code>Hallo Anna</code><small>abfangen mit <code>x=$(gruss …)</code></small></div>
        <div className="ret code-r"><b>Exit-Code</b> (return)<br /><code>0</code><small>steht danach in <code>$?</code></small></div>
      </div>
    </div>
  );
}

function Pipe() {
  return (
    <div className="dg-pipe">
      <div className="proc"><code>cat access.log</code></div>
      <div className="link"><span>stdout → stdin</span></div>
      <div className="proc"><code>grep "404"</code></div>
      <div className="link"><span>stdout → stdin</span></div>
      <div className="proc"><code>wc -l</code></div>
      <div className="link end"><span>stdout</span></div>
      <div className="screen">🖥 17</div>
      <div className="note">Jeder Befehl ist ein eigener Prozess. Alle laufen gleichzeitig; die Daten fließen von links nach rechts. Fehlermeldungen (stderr) gehen <b>nicht</b> durch die Pipe, sondern direkt auf den Bildschirm.</div>
    </div>
  );
}

const DIAGRAMS: Record<DiagramName, () => ReactNode> = {
  streams: Streams,
  'subshell-vs-source': SubshellVsSource,
  permissions: Permissions,
  'exit-codes': ExitCodes,
  'if-flow': IfFlow,
  'loop-flow': LoopFlow,
  redirects: Redirects,
  quoting: Quoting,
  'path-lookup': PathLookup,
  'fs-hierarchy': FsHierarchy,
  'function-call': FunctionCall,
  pipe: Pipe,
};

export function Diagram({ name, caption }: { name: DiagramName; caption?: string }) {
  const D = DIAGRAMS[name];
  return (
    <figure className="diagram">
      {D ? <D /> : <p>Unbekanntes Diagramm: {name}</p>}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
