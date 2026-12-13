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
