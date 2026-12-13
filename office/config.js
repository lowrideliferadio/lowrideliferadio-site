/* Office settings. aiEndpoint stays null until a small proxy on the Oracle VM is set up.
   The proxy holds the free-LLM key server-side; never put a key in this file. */
window.OFFICE_CONFIG = {
  aiEndpoint: null,      // e.g. 'https://stream.lowrideliferadio.com/office-ai/chat' (POST JSON, returns {reply})
  aiTimeoutMs: 12000
};
