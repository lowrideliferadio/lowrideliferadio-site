# /office/ — Lowride Paper Co. (South Austin branch)

A three.js office where the crew keeps an eye on Lowride Life Radio and Jet Life Radio.
Live at https://lowrideliferadio.com/office/

- `js/world.js` builds the building and props. `js/textures.js` makes the canvas textures.
- `js/crew.js` has the characters, poses, walk graph and routines.
- `js/radio.js` handles the booth audio and polls the public now-playing, history and Icecast status endpoints.
- `js/brain.js` has the jokes, status lines, scripted chat and the AI hook (`ask()`).
- `config.js` sets `aiEndpoint`. Leave it null until the proxy exists.

URL options: `?room=booth` (also bullpen, boss, conference, kitchen, annex, accounting, reception, lounge) and `?hour=13` to preview the lighting.

## AI chat contract (for later)
The browser POSTs `{crew:{id,name,role,watch,doing,status,alert}, message, context:{selected,playing,stations:{llr,jlr},timeline:[...]}}`
to `OFFICE_CONFIG.aiEndpoint` and expects `{"reply":"..."}`. If it fails or times out, scripted replies are used.

## DJ booth console
Tap the gold DJ BOOTH tag (or the desk, or press E when you walk up to it) to open the console. It drives the live Lowride Life station through the studio API at https://stream.lowrideliferadio.com (now playing, queue, library search, drops, Mimi talk break, live bed level). It needs the studio login: the API sets an HttpOnly session cookie, and no password or key is stored in this repo. Caddy allows credentialed CORS for https://lowrideliferadio.com only. There is deliberately no skip, play-now, or kill control. Add ?booth=1 to the URL to open it on load.
