// Marty Scoville voice: pre-rendered ORIGINAL male voice (Kokoro-82M am_puck, speed 1.08), hosted by office-ai on the Jet Life server.
// Not a clone of any real person. Maps Marty's exact bubble text to a clip id + length in seconds.
export const MARTY_CLIPS = {
  "My door is always open. Literally. The hinge broke in March. Please stop walking in.": [
    "joke01",
    4.94
  ],
  "Somebody asked if I'm a people person. I'm a person. I've met people. So, yes. Twice.": [
    "joke02",
    4.92
  ],
  "Teamwork makes the dream work. The dream is me, retiring on a yacht shaped like a stapler.": [
    "joke03",
    4.9
  ],
  "You miss 100% of the paper you don't sell. That's mine. I said it just now. Write it down. On paper. That you bought from us.": [
    "joke04",
    7.03
  ],
  "They say laughter is the best medicine. So I swapped our dental plan for a clown. Theo says that's 'a lawsuit.' Theo says a lot of things.": [
    "joke05",
    7.75
  ],
  "Wow, look how hard everybody's working. ...That's what she typed. In an email. To HR. Theo, that one's fine, right? Theo?": [
    "joke06",
    6.79
  ],
  "This deal is so big and so long and it just keeps going... that's what the contract said. It's 90 pages. Legal is crying.": [
    "joke07",
    7.18
  ],
  "Why did the paper salesman break up with the printer? Too many issues. Paper jams. Emotional ink.": [
    "joke08",
    5.28
  ],
  "I'm not a regular boss. I'm a cool boss. I know all the lyrics. Mostly the hums.": [
    "joke09",
    4.3
  ],
  "Every morning I look in the mirror and say 'Marty, you magnificent paper wizard.' Then it fogs up. Still counts.": [
    "joke10",
    6.26
  ],
  "World's Best Boss. It's right on the mug. The store was very selective. They only sell it to people with money.": [
    "joke11",
    5.74
  ],
  "Trust exercise! Everybody close your eyes. ...Okay, I took the last donut. That WAS the exercise. Trust: broken. Lesson: learned.": [
    "joke12",
    7.75
  ],
  "My speech has three parts. Part one: Go. Part two: Team. Part three... I forgot part three, but it had a star wipe.": [
    "joke13",
    6.96
  ],
  "Low and slow, people. That is how they roll on the South Side, and that is how we roll paper. Wait. We do not roll it. We sell it. Flat.": [
    "joke14",
    7.8
  ],
  "'Stapler in Jell-O.' I just love saying it. Sounds like a band. I'm booking them for the holiday party.": [
    "joke15",
    5.86
  ],
  "If I had a nickel for every great idea I've had, I'd have... a button and a mint. That's two things. That's a portfolio.": [
    "joke16",
    6.7
  ],
  "Paige, hold my calls. Unless it is my mom. Or a radio contest. Or anyone. Put them all through. I am lonely.": [
    "joke17",
    6.6
  ],
  "I come in on weekends. Nobody's here, so I run meetings with the ficus. The ficus has never once rolled its eyes at me.": [
    "joke18",
    7.08
  ],
  "Kurt, please put the chili down. ...I've said that before. I'll say it again. It's kind of our thing now.": [
    "joke19",
    5.23
  ],
  "Synergy is like energy, but somebody added a Y. And the Y stands for... why are we not selling more paper?": [
    "joke20",
    6.38
  ],
  "I asked the radio for a sign. It played a slow jam. So the 3 PM meeting is slow-jam themed. Attendance is mandatory and smooth.": [
    "joke21",
    8.52
  ],
  "Dwayne, I'm making you Assistant to the Assistant. It's not a demotion, it's a circle. A circle of trust. Of paper.": [
    "joke22",
    6.34
  ],
  "Some people climb the corporate ladder. I took the corporate elevator. It was out of order. I live on this floor now.": [
    "joke23",
    6.07
  ],
  "I put the \"fun\" in \"fundamentally understaffed.\"": [
    "joke24",
    2.35
  ],
  "Pro tip: if a client says no, just keep talking until they forget the question. That's not sales, that's stamina.": [
    "joke25",
    6.31
  ],
  "Dwayne, turn it up. No, the other way. That is down. Dwayne, that is mute.": [
    "song06",
    3.53
  ],
  "This one goes out to our clients. All three of them. Love you, Doug.": [
    "song07",
    3.38
  ],
  "That is our station! I am basically a sponsor. I listen. That is sponsoring.": [
    "jingle1",
    4.01
  ],
  "Jingle! Everybody sing it. ...Nobody? Fine. I will sing it at the party.": [
    "jingle2",
    3.96
  ],
  "An ad! Listen up, everybody. This is how professionals sell things. Take notes.": [
    "ad1",
    4.2
  ],
  "Commercial break. Perfect time for my commercial: me. I am great. Thank you.": [
    "ad2",
    4.03
  ],
  "A mix! Twenty minutes, no stops. Like my performance reviews: long, smooth, nobody can stop it.": [
    "mix1",
    5.3
  ],
  "DJ Luna is cooking. Do not talk to her. Do not talk to me. I am vibing.": [
    "mix2",
    4.13
  ],
  "Conference room, everybody! Five minutes! Bring your enthusiasm! And snacks.": [
    "meeting",
    4.15
  ]
};

const norm = (s) => String(s).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim();
const INDEX = new Map(Object.entries(MARTY_CLIPS).map(([k, v]) => [norm(k), v]));
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

export class MartyVoice {
  constructor({ base, radio }) {
    this.base = (base || '').replace(/\/$/, ''); this.radio = radio;
    this.muted = false; try { this.muted = localStorage.getItem('office.martyMuted') === '1'; } catch (e) { }
    this.unlocked = false; this.el = new Audio(); this.el.preload = 'auto'; this.el.setAttribute('playsinline', '');
    this.token = 0; this.ducked = false; this.prevVol = 1; this.speaking = false;
    // iOS only lets audio start after a user gesture: unlock this element on the very first tap, so the same tap on Marty can speak.
    const unlock = () => {
      if (this.unlocked) return; this.unlocked = true;
      try { const a = this.el; a.src = SILENT; const p = a.play(); if (p) p.catch(() => { }); } catch (e) { }
    };
    for (const ev of ['pointerdown', 'touchend', 'mousedown', 'keydown']) document.addEventListener(ev, unlock, { capture: true, passive: true });
    const done = () => { this.speaking = false; this.unduck(); };
    this.el.addEventListener('ended', done);
    this.el.addEventListener('error', () => { if (this.speaking) done(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); });
  }
  clipFor(text) { const c = INDEX.get(norm(text)); return c ? { id: c[0], dur: c[1], url: this.base + '/' + c[0] + '.mp3' } : null; }
  setMuted(m) { this.muted = m; try { localStorage.setItem('office.martyMuted', m ? '1' : '0'); } catch (e) { } if (m) this.stop(); }
  stop() { this.token++; try { this.el.pause(); } catch (e) { } this.speaking = false; this.unduck(); }
  duck() {
    const a = this.radio?.audio; if (!a || this.ducked) return;
    this.prevVol = a.volume; try { a.volume = this.prevVol * 0.6; this.ducked = true; } catch (e) { }
  }
  unduck() { const a = this.radio?.audio; if (!a || !this.ducked) return; try { a.volume = this.prevVol; } catch (e) { } this.ducked = false; }
  // Starts the clip for this text. Returns clip length in ms when playback was attempted, else 0.
  speak(text) {
    if (!this.base || this.muted || !this.unlocked) return 0;
    const c = this.clipFor(text); if (!c) return 0;
    const t = ++this.token;
    try {
      this.unduck(); this.el.pause(); this.el.src = c.url; this.speaking = true;
      const p = this.el.play();
      if (p) p.then(() => { if (t === this.token && this.speaking) this.duck(); }).catch(() => { if (t === this.token) { this.speaking = false; this.unduck(); } });
      else this.duck();
      return Math.round(c.dur * 1000);
    } catch (e) { this.speaking = false; return 0; }
  }
}
