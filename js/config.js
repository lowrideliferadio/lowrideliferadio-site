/* Site configuration — the only place with station URLs. */
window.ETB_SITE = {
  prelaunch: false,   // true until the stream server is live; then rebuild with PRELAUNCH=0
  station: 'Lowride Life Radio',
  tagline: 'Underground hip hop internet radio · live 24/7',
  api: 'https://stream.lowrideliferadio.com',              // ET Broadcaster API (now playing, schedule, map)
  streams: {
    mp3: 'https://stream.lowrideliferadio.com/stream',  // MP3 320k (every browser) via Caddy :443
    aac: 'https://stream.lowrideliferadio.com/stream.aac',
    hls: 'https://stream.lowrideliferadio.com/hls/live.m3u8',   // iPhone only, and only when the playlist checks live (js/streams.js)
  },
  studioOrigin: 'https://studio.lowrideliferadio.com',   // the owner studio may live-preview settings in an iframe
  socials: [ // text links only (no third-party logos)
    {label: 'Instagram', url: 'https://www.instagram.com/lowridelife.radio'}
  ]
};
