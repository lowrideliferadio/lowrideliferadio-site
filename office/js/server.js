// Optional link to the always-on office-ai helper on the Jet Life server.
// Pulls what happened while the page was closed (timeline + alerts). Falls back silently if unreachable.
export function syncServer(onState, everyMs = 30000) {
  const url = (window.OFFICE_CONFIG || {}).stateEndpoint; if (!url) return;
  const tick = async () => {
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 8000);
      const r = await fetch(url, { signal: c.signal, cache: 'no-store' }); clearTimeout(t);
      if (r.ok) onState(await r.json());
    } catch (e) { /* helper offline: the page keeps working on its own */ }
  };
  tick(); setInterval(tick, everyMs);
}
