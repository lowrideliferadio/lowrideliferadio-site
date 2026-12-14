/* Office settings. aiEndpoint/stateEndpoint point at the office-ai helper on the Jet Life Oracle VM (falls back to scripted if offline).
   The proxy holds the free-LLM key server-side; never put a key in this file. */
window.OFFICE_CONFIG = {
  aiEndpoint: 'https://stream.jetliferadio.com/office-ai/chat',   // POST JSON, returns {reply}; key stays on the server
  stateEndpoint: 'https://stream.jetliferadio.com/office-ai/state', // GET: overnight timeline + alerts from the 24/7 helper
  aiTimeoutMs: 12000,
  studioApi: 'https://stream.lowrideliferadio.com',   // DJ booth console: the studio API. Auth is the studio login session cookie; no key here
  voiceBase: 'https://stream.jetliferadio.com/office-ai/voice'   // Marty's pre-rendered joke clips: <voiceBase>/<id>.mp3
};
