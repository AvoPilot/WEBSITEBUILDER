import { useState } from 'react';
import Site from './Site.jsx';
import { OptionCard } from './Options.jsx';
import { requestOptions } from './api.js';
import './app.css';

const EXAMPLE = {
  business: {
    name: 'Kora Coffee',
    industry: 'Specialty coffee roastery',
    description:
      'Kora roasts single-origin coffee in small batches in Bengaluru and ships it fresh across India within 48 hours. We also run a café and weekend brewing classes.',
    audience: 'Young professionals who care about good coffee',
    tone: 'Warm, crafted, a little playful',
    goal: 'Shop the beans',
  },
  referenceUrls: ['https://bluebottlecoffee.com', '', ''],
  designNotes: 'Earthy colours are fine but it should feel modern, not rustic.',
};

const EMPTY = { business: { name: '', industry: '', description: '', audience: '', tone: '', goal: '' }, referenceUrls: ['', '', ''], designNotes: '' };

function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function download(name, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

const readFile = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });

export default function App() {
  const [form, setForm] = useState(EMPTY);
  const [designImage, setDesignImage] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | done
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [chosen, setChosen] = useState(null);

  const setBiz = (k) => (e) => setForm((f) => ({ ...f, business: { ...f.business, [k]: e.target.value } }));
  const setRef = (i) => (e) => setForm((f) => ({ ...f, referenceUrls: f.referenceUrls.map((u, j) => (j === i ? e.target.value : u)) }));

  async function onImage(e) {
    const file = e.target.files?.[0];
    if (!file) return setDesignImage(null);
    if (file.size > 4 * 1024 * 1024) {
      setError('That image is over 4 MB. Choose a smaller logo or screenshot.');
      e.target.value = '';
      return;
    }
    setDesignImage(await readFile(file));
  }

  async function generate(e) {
    e.preventDefault();
    setError('');
    if (!form.business.name.trim() || !form.business.description.trim()) {
      setError('Add the business name and what it does, then generate again.');
      return;
    }
    setStatus('loading');
    setChosen(null);
    setResult(await requestOptions({ ...form, referenceUrls: form.referenceUrls.filter(Boolean), designImage }));
    setStatus('done');
    requestAnimationFrame(() => document.getElementById('options')?.scrollIntoView({ behavior: 'smooth' }));
  }

  if (chosen) {
    return (
      <div className="full">
        <div className="toolbar">
          <button className="btn ghost" onClick={() => setChosen(null)}>Back to options</button>
          <span className="toolbar-name">{chosen.name}</span>
          <button className="btn" onClick={() => download(`${chosen.copy.brand.replace(/\W+/g, '-').toLowerCase()}-design.json`, chosen)}>
            Download design brief
          </button>
        </div>
        <Site brief={chosen} />
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-head">
        <span className="logo">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="9" height="9" rx="2" /><rect x="13" y="2" width="9" height="9" rx="4.5" /><rect x="2" y="13" width="9" height="9" rx="4.5" /><rect x="13" y="13" width="9" height="9" rx="2" /></svg>
          Fourfold
        </span>
        <span className="head-note">Describe a business, get four 3D website directions</span>
      </header>

      <main>
        <form className="brief-form" onSubmit={generate}>
          <div className="form-intro">
            <h1>What are we designing?</h1>
            <p>Tell us about the business and share sites you like. You’ll get four different homepage designs to choose from.</p>
            <button type="button" className="link" onClick={() => setForm(EXAMPLE)}>Fill in an example</button>
          </div>

          <fieldset>
            <legend>The business</legend>
            <div className="grid2">
              <Field label="Business name"><input value={form.business.name} onChange={setBiz('name')} placeholder="Kora Coffee" required /></Field>
              <Field label="Industry"><input value={form.business.industry} onChange={setBiz('industry')} placeholder="Coffee roastery" /></Field>
            </div>
            <Field label="What the business does">
              <textarea rows={3} value={form.business.description} onChange={setBiz('description')} placeholder="What you sell, where, and what makes you different" required />
            </Field>
            <div className="grid3">
              <Field label="Who it’s for"><input value={form.business.audience} onChange={setBiz('audience')} placeholder="Young professionals" /></Field>
              <Field label="Tone"><input value={form.business.tone} onChange={setBiz('tone')} placeholder="Warm, premium" /></Field>
              <Field label="Main button text"><input value={form.business.goal} onChange={setBiz('goal')} placeholder="Book a table" /></Field>
            </div>
          </fieldset>

          <fieldset>
            <legend>Look and feel</legend>
            <div className="grid3">
              {form.referenceUrls.map((u, i) => (
                <Field key={i} label={`Reference site ${i + 1}`}>
                  <input type="url" value={u} onChange={setRef(i)} placeholder="https://" />
                </Field>
              ))}
            </div>
            <div className="grid2">
              <Field label="Design notes"><textarea rows={2} value={form.designNotes} onChange={(e) => setForm((f) => ({ ...f, designNotes: e.target.value }))} placeholder="Colours to use or avoid, things you like" /></Field>
              <Field label="Logo or design image" hint="PNG or JPG, up to 4 MB"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={onImage} /></Field>
            </div>
          </fieldset>

          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn big" disabled={status === 'loading'}>
            {status === 'loading' ? 'Designing four options…' : 'Generate 4 options'}
          </button>
          {status === 'loading' && <p className="wait">Reading your reference sites and writing four briefs. This usually takes 20–40 seconds.</p>}
        </form>

        {result && (
          <section id="options" className="results" aria-live="polite">
            <div className="results-head">
              <h2>Pick a direction</h2>
              <span className="provider">Made with {result.provider}</span>
            </div>
            {result.notes?.length > 0 && <p className="note">{result.notes[0]}</p>}
            {result.references?.length > 0 && (
              <ul className="refs">
                {result.references.map((r) => (
                  <li key={r.url} className={r.error ? 'ref-bad' : ''}>
                    {r.screenshot && <img src={r.screenshot} alt="" />}
                    <span>{r.error ? `${r.url}: ${r.error}` : r.title || r.url}</span>
                    {r.colors?.length > 0 && (
                      <span className="swatches">{r.colors.slice(0, 5).map((c) => <span key={c} style={{ background: c }} title={c} />)}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="options">
              {result.briefs.map((b, i) => (
                <OptionCard key={b.id} brief={b} index={i} onChoose={() => { setChosen(b); window.scrollTo(0, 0); }} />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
