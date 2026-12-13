// Scripted, data-driven crew brain + the hook for a real AI backend later.
import { STATIONS } from './radio.js?v=3';

const pick = (a) => a[(Math.random() * a.length) | 0];
const ago = (ms) => { const s = Math.round((Date.now() - ms) / 1000); return s < 60 ? s + 's ago' : Math.round(s / 60) + ' min ago'; };
const trk = (st) => st.title ? '"' + st.title + '"' + (st.artist ? ' by ' + st.artist : '') : 'nothing I can see';

// Original bits written in a clueless-regional-manager voice.
export const JOKES = [
  ['My door is always open. Literally. The hinge broke in March. Please stop walking in.', 'shrug'],
  ["Somebody asked if I'm a people person. I'm a person. I've met people. So, yes. Twice.", 'guns'],
  ['Teamwork makes the dream work. The dream is me, retiring on a yacht shaped like a stapler.', 'jazz'],
  ["You miss 100% of the paper you don't sell. That's mine. I said it just now. Write it down. On paper. That you bought from us.", 'point'],
  ["They say laughter is the best medicine. So I swapped our dental plan for a clown. Theo says that's 'a lawsuit.' Theo says a lot of things.", 'hips'],
  ["Wow, look how hard everybody's working. ...That's what she typed. In an email. To HR. Theo, that one's fine, right? Theo?", 'facepalm'],
  ["This deal is so big and so long and it just keeps going... that's what the contract said. It's 90 pages. Legal is crying.", 'jazz'],
  ['Why did the paper salesman break up with the printer? Too many issues. Paper jams. Emotional ink.', 'guns'],
  ["I'm not a regular boss. I'm a cool boss. I know all the lyrics. Mostly the hums.", 'shrug'],
  ["Every morning I look in the mirror and say 'Marty, you magnificent paper wizard.' Then it fogs up. Still counts.", 'jazz'],
  ["World's Best Boss. It's right on the mug. The store was very selective. They only sell it to people with money.", 'point'],
  ["Trust exercise! Everybody close your eyes. ...Okay, I took the last donut. That WAS the exercise. Trust: broken. Lesson: learned.", 'laugh'],
  ["My speech has three parts. Part one: Go. Part two: Team. Part three... I forgot part three, but it had a star wipe.", 'shrug'],
  ['Low and slow, people. That is how they roll on the South Side, and that is how we roll paper. Wait. We do not roll it. We sell it. Flat.', 'hips'],
  ["'Stapler in Jell-O.' I just love saying it. Sounds like a band. I'm booking them for the holiday party.", 'guns'],
  ["If I had a nickel for every great idea I've had, I'd have... a button and a mint. That's two things. That's a portfolio.", 'shrug'],
  ['Paige, hold my calls. Unless it is my mom. Or a radio contest. Or anyone. Put them all through. I am lonely.', 'point'],
  ["I come in on weekends. Nobody's here, so I run meetings with the ficus. The ficus has never once rolled its eyes at me.", 'jazz'],
  ["Kurt, please put the chili down. ...I've said that before. I'll say it again. It's kind of our thing now.", 'facepalm'],
  ['Synergy is like energy, but somebody added a Y. And the Y stands for... why are we not selling more paper?', 'point'],
  ['I asked the radio for a sign. It played a slow jam. So the 3 PM meeting is slow-jam themed. Attendance is mandatory and smooth.', 'jazz'],
  ["Dwayne, I'm making you Assistant to the Assistant. It's not a demotion, it's a circle. A circle of trust. Of paper.", 'guns'],
  ['Some people climb the corporate ladder. I took the corporate elevator. It was out of order. I live on this floor now.', 'shrug'],
  ['I put the "fun" in "fundamentally understaffed."', 'jazz'],
  ["Pro tip: if a client says no, just keep talking until they forget the question. That's not sales, that's stamina.", 'point'],
];
export const SONG = [
  (s) => (s.artist || 'This') + '! This is my jam. I do not know what a jam is, but this is it.',
  (s) => '"' + s.title + '"! Paige, write this down: official song of Q4.',
  (s) => 'Everybody stop working, it is "' + s.title + '". ...Okay, keep working, but rhythmically.',
  (s) => (s.artist || 'This artist') + ' is basically me, if I were cooler. And could sing. And was someone else.',
  (s) => 'I once danced to "' + s.title + '" at a wedding. Not my wedding. They asked me to leave. Worth it.',
  (s) => 'Dwayne, turn it up. No, the other way. That is down. Dwayne, that is mute.',
  (s) => 'This one goes out to our clients. All three of them. Love you, Doug.',
];
const STATION_LINES = {
  jingle: ['That is our station! I am basically a sponsor. I listen. That is sponsoring.', 'Jingle! Everybody sing it. ...Nobody? Fine. I will sing it at the party.'],
  ad: ['An ad! Listen up, everybody. This is how professionals sell things. Take notes.', 'Commercial break. Perfect time for my commercial: me. I am great. Thank you.'],
  mix: ['A mix! Twenty minutes, no stops. Like my performance reviews: long, smooth, nobody can stop it.', 'DJ Luna is cooking. Do not talk to her. Do not talk to me. I am vibing.'],
};
export function songComment(s) {
  if (/jingle|imaging|drop/i.test(s.type + ' ' + s.artist) && s.type !== 'mix') return pick(STATION_LINES.jingle);
  if (/\b(ad|promo|spot|commercial)\b/i.test(s.type)) return pick(STATION_LINES.ad);
  if (s.type === 'mix') return pick(STATION_LINES.mix);
  return pick(SONG)(s);
}

// What someone says when you tap them: built from live station data + what they're doing.
export function statusLine(p, R) {
  const L = R.st.llr, J = R.st.jlr; const id = p.def.id; const doing = p.label;
  const llrOk = L.ok !== false, jlrOk = J.ok !== false;
  switch (p.def.watch) {
    case 'boss': return pick(JOKES)[0];
    case 'llr-stream': return p.alert ? 'ALERT. ' + p.alert + ' I have locked the supply closet as a precaution.' : 'Lowride stream: ' + (L.onAir ? 'ON AIR' : 'checking') + '. Endpoint answered ' + (L.lastOk ? ago(L.lastOk) : 'not yet') + '. ' + (L.listeners ?? '?') + ' listeners. Perimeter secure.';
    case 'jlr-stream': return p.alert ? p.alert + ' I put my crossword down for this. That is how serious it is.' : 'Jet Life is up. ' + (J.listeners ?? '?') + ' listening. Playing ' + trk(J) + '. Now, a seven-letter word for "leave me alone"...';
    case 'llr-stale': { const m = Math.round((Date.now() - L.trackSince) / 60000); return p.alert ? p.alert : 'I audit the Lowride playlist. Current item has run ' + m + ' min' + (L.duration ? ' of ' + Math.round(L.duration / 60) : '') + '. Within tolerance. Barely.'; }
    case 'jlr-stale': { const m = Math.round((Date.now() - J.trackSince) / 60000); return p.alert ? p.alert : 'Jet Life track changes look healthy, hon. This one started ' + m + ' min ago. Did you eat?'; }
    case 'listeners': return 'Listener count: Lowride ' + (L.listeners ?? '?') + (L.peak != null ? ' (peak today ' + L.peak + ')' : '') + ', Jet Life ' + (J.listeners ?? '?') + (J.peak != null ? ' (peak ' + J.peak + ')' : '') + '. The numbers do not lie. Kurt does.';
    case 'llr-repeats': return p.alert ? p.alert + ' I filed a form. Nobody read it.' : 'I watch the Lowride play log for repeats. Last ' + (L.history.length || 'few') + ' plays look clean. No ad has played twice. Yet.';
    case 'servers': return (L.iceOk === false || J.iceOk === false) ? 'One of the servers is acting up. I have seen worse. I have caused worse.' : 'Both Icecast servers answer. ' + (L.mounts || '?') + ' Lowride mounts, ' + (J.mounts || '?') + ' Jet Life. I used to run a server farm. Different kind of server. Different kind of farm.';
    case 'icecast': return p.alert ? p.alert : 'Monitoring the stream servers from my laptop. Lowride Icecast ' + (L.iceOk ? 'OK' : '?') + ', Jet Life ' + (J.iceOk ? 'OK' : '?') + '. I am basically DevOps. I am a temp.';
    case 'booth': { const S = R.st[R.sel]; return (R.wantPlay ? "We're live! " : "Booth's ready, hit play up top. ") + 'On ' + STATIONS[R.sel].short + ' right now: ' + trk(S) + '.'; }
    case 'front-desk': return 'Lowride Paper, South Austin branch, this is Paige. ' + (llrOk && jlrOk ? 'Both stations are up and nobody has called to complain. A miracle.' : 'I have had calls about a station being down. I forwarded them to Dwayne. Sorry.');
    case 'songs': return 'Is this ' + (R.st[R.sel].artist || 'the radio') + '? I could totally harmonize with this. Want to hear? ...I am going to do it anyway.';
    case 'vibes': return 'Okay so ' + trk(R.st[R.sel]) + ' is playing and I am obsessed. Also, Ryder has not texted me back.';
    case 'snacks': return 'I am ' + doing + '. Fun fact: ' + (L.listeners ?? 0) + ' listeners is ' + (L.listeners ?? 0) + ' more people who could split a pizza with me.';
    case 'pranks': return 'Quiet. I just moved Dwayne\'s desk one inch to the left. He will notice in about three days.';
    default: return 'I am ' + doing + '.';
  }
}

export function scriptedReply(p, text, R) {
  const q = text.toLowerCase(); const S = R.st[R.sel]; const L = R.st.llr, J = R.st.jlr;
  if (/joke|funny|laugh/.test(q)) return p.def.id === 'marty' ? pick(JOKES)[0] : 'You want a joke? Go ask Marty. Actually, please do not. He will tell twelve.';
  if (/playing|song|track|on air/.test(q)) return 'On Lowride: ' + trk(L) + '. On Jet Life: ' + trk(J) + '.';
  if (/listen|how many|audience/.test(q)) return 'Lowride has ' + (L.listeners ?? '?') + ' listening, Jet Life ' + (J.listeners ?? '?') + '.';
  if (/ad|repeat|twice/.test(q)) return L.repeat ? 'Yes, I see a repeat on Lowride: "' + L.repeat + '". Theo flagged it.' : 'Nothing repeated in the last ' + (L.history.length || 'few') + ' Lowride plays.';
  if (/down|status|health|ok|up\b/.test(q)) return 'Lowride: ' + (L.ok === false ? 'DOWN (' + L.err + ')' : 'up') + '. Jet Life: ' + (J.ok === false ? 'DOWN (' + J.err + ')' : 'up') + (L.stale || J.stale ? '. One station has had the same track a long time.' : '. All good.');
  if (/next|schedule|show/.test(q)) return 'The schedule lives on the station server. Right now the show is ' + (L.show || 'the autoDJ') + ' on Lowride.';
  if (/who are you|your job|what do you do/.test(q)) return 'I am ' + p.def.name + ', ' + p.def.role + '. ' + statusLine(p, R);
  return statusLine(p, R);
}

// Real AI later: set window.OFFICE_CONFIG.aiEndpoint to a small proxy on the Oracle VM.
// The browser never holds an API key; the proxy adds it server-side.
export async function ask(p, text, R, timeline) {
  const cfg = window.OFFICE_CONFIG || {};
  if (cfg.aiEndpoint) {
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), cfg.aiTimeoutMs || 12000);
      const r = await fetch(cfg.aiEndpoint, { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        crew: { id: p.def.id, name: p.def.name, role: p.def.role, watch: p.def.watch, doing: p.label, status: p.status, alert: p.alert || null },
        message: String(text).slice(0, 500),
        context: { selected: R.sel, playing: R.wantPlay, stations: Object.fromEntries(Object.entries(R.st).map(([k, s]) => [k, { ok: s.ok, onAir: s.onAir, title: s.title, artist: s.artist, type: s.type, listeners: s.listeners, peak: s.peak, stale: s.stale, repeat: s.repeat, iceOk: s.iceOk }])), timeline: timeline.slice(0, 12).map(e => e.text) },
      }) });
      clearTimeout(t);
      if (r.ok) { const j = await r.json(); if (j && typeof j.reply === 'string' && j.reply.trim()) return { text: j.reply.trim().slice(0, 600), ai: true }; }
    } catch (e) { /* fall through to scripted */ }
  }
  return { text: scriptedReply(p, text, R), ai: false };
}
