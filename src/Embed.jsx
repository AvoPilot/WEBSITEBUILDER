import { useEffect, useRef, useState } from 'react';
import Site from './Site.jsx';
import { OptionCard } from './Options.jsx';
import { requestOptions } from './api.js';
import { finalizeBriefs } from '../shared/brief.js';
import './embed.css';

// Embed mode: open Fourfold at /?embed inside an <iframe> in your own app.
// Your app talks to it with postMessage (see README, "Use Fourfold inside your app").
//
// Your app -> Fourfold
//   { type: 'fourfold:generate', business, referenceUrls, designNotes, designImage }
//   { type: 'fourfold:show', briefs }      // briefs you already got from POST /api/options
// Fourfold -> your app
//   { type: 'fourfold:ready' }
//   { type: 'fourfold:status', status: 'loading' | 'error', message }
//   { type: 'fourfold:options', briefs, provider }
//   { type: 'fourfold:chosen', brief }
//   { type: 'fourfold:resize', height }

// Optional allow-list, set at build time: VITE_ALLOWED_ORIGINS=https://app.example.com,https://staging.example.com
const ALLOWED = (import.meta.env.VITE_ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
const allowed = (origin) => ALLOWED.length === 0 || ALLOWED.includes(origin);

export default function Embed() {
  const [state, setState] = useState({ status: 'waiting' });
  const [preview, setPreview] = useState(null);
  const [chosenId, setChosenId] = useState(null);
  const parent = useRef(null); // origin of the app that sent us work; replies go only there

  const send = (msg) => {
    if (window.parent === window) return;
    window.parent.postMessage(msg, parent.current || '*');
  };

  useEffect(() => {
    async function onMessage(e) {
      if (e.source !== window.parent || !allowed(e.origin)) return;
      const msg = e.data || {};
      if (msg.type !== 'fourfold:generate' && msg.type !== 'fourfold:show') return;
      parent.current = e.origin;
      setPreview(null);
      setChosenId(null);

      if (msg.type === 'fourfold:show') {
        const briefs = finalizeBriefs(msg.briefs, {});
        setState({ status: 'done', briefs });
        send({ type: 'fourfold:options', briefs, provider: 'host' });
        return;
      }
      if (!msg.business?.name || !msg.business?.description) {
        const message = 'Fourfold needs business.name and business.description.';
        setState({ status: 'error', message });
        send({ type: 'fourfold:status', status: 'error', message });
        return;
      }
      setState({ status: 'loading' });
      send({ type: 'fourfold:status', status: 'loading' });
      try {
        const result = await requestOptions(msg);
        setState({ status: 'done', briefs: result.briefs });
        send({ type: 'fourfold:options', briefs: result.briefs, provider: result.provider });
      } catch (err) {
        setState({ status: 'error', message: err.message });
        send({ type: 'fourfold:status', status: 'error', message: err.message });
      }
    }
    window.addEventListener('message', onMessage);
    send({ type: 'fourfold:ready' });
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Tell the host how tall we are, so it can size the iframe with no inner scrollbar.
  useEffect(() => {
    const ro = new ResizeObserver(() => send({ type: 'fourfold:resize', height: document.documentElement.scrollHeight }));
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);

  function choose(brief) {
    setChosenId(brief.id);
    setPreview(null);
    send({ type: 'fourfold:chosen', brief });
  }

  if (preview) {
    return (
      <div className="embed-full">
        <div className="toolbar">
          <button className="btn ghost" onClick={() => setPreview(null)}>Back to options</button>
          <span className="toolbar-name">{preview.name}</span>
          <button className="btn" onClick={() => choose(preview)}>Choose this design</button>
        </div>
        <Site brief={preview} />
      </div>
    );
  }

  return (
    <div className="embed">
      {state.status === 'waiting' && <p className="embed-msg">Waiting for business details…</p>}
      {state.status === 'error' && <p className="embed-msg error" role="alert">{state.message}</p>}
      {state.status === 'loading' && (
        <div className="options" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="option skeleton">
              <div className="skeleton-pic" />
              <div className="option-meta"><span>Designing option {n}…</span></div>
            </div>
          ))}
        </div>
      )}
      {state.status === 'done' && (
        <div className="options">
          {state.briefs.map((b, i) => (
            <div key={b.id} className={chosenId === b.id ? 'chosen' : ''}>
              <OptionCard brief={b} index={i} actionLabel={chosenId === b.id ? 'Chosen' : 'Choose this design'} onChoose={() => choose(b)} onPreview={() => setPreview(b)} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
