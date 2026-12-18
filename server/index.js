import express from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { analyzeAll } from './analyze.js';
import { buildPrompt } from './prompt.js';
import { generateOptions } from './providers.js';
import { finalizeBriefs, offlineBriefs } from '../shared/brief.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// Tiny .env loader so there is nothing extra to install.
const envFile = path.join(root, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const app = express();
app.use(express.json({ limit: '8mb' }));

// ALLOWED_ORIGINS: your app's address(es), comma separated, e.g. https://app.example.com
// When set, only those sites may put Fourfold in an iframe or call the API from a browser.
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use((req, res, next) => {
  if (allowedOrigins.length) {
    res.setHeader('Content-Security-Policy', `frame-ancestors 'self' ${allowedOrigins.join(' ')}`);
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'content-type');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
  }
  next();
});

// Render checks this, and your app can call it early to wake a sleeping free server.
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/options', async (req, res) => {
  const { business = {}, referenceUrls = [], designNotes = '', designImage = null } = req.body || {};
  if (!business.name || !business.description) {
    return res.status(400).json({ error: 'Business name and description are required.' });
  }
  const started = Date.now();
  const analysis = await analyzeAll(referenceUrls);
  const images = analysis.filter((a) => a.screenshot).map((a) => a.screenshot);
  if (typeof designImage === 'string' && designImage.startsWith('data:image/')) images.push(designImage);

  const prompt = buildPrompt({ ...business, hasDesignImage: Boolean(designImage) }, analysis, designNotes);
  const ai = await generateOptions(prompt, images);

  const briefs = ai.options ? finalizeBriefs(ai.options, business) : offlineBriefs(business, analysis);
  res.json({
    briefs,
    provider: ai.provider || 'offline',
    notes: ai.provider ? [] : ['No AI provider answered, so these options were made offline.', ...ai.errors],
    references: analysis.map(({ url, title, colors, fonts, error, screenshot }) => ({ url, title, colors, fonts, error, screenshot })),
    ms: Date.now() - started,
  });
});

// In production, serve the built React app too.
const dist = path.join(root, 'dist');
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const port = Number(process.env.PORT || 8787);
app.listen(port, () => console.log(`API ready on http://localhost:${port}`));
