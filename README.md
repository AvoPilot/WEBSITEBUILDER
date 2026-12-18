# Fourfold

Describe a business, add a few websites you like, and get **four different 3D homepage designs** to choose from. Built to run for free.

## How it works

1. **The user fills in the form:** business details, up to 3 reference websites, design notes and an optional logo or design image.
2. **The server reads the reference sites** (`server/analyze.js`). A headless browser opens each one, takes a screenshot and measures its real colours and fonts. No AI, no cost.
3. **One AI call writes four design briefs** (`server/prompt.js`, `server/providers.js`). A brief is a small JSON object: palette, fonts, layout, which 3D hero to use, and the page text. One request per user keeps you inside free limits.
4. **The briefs are cleaned up** (`shared/brief.js`): only known fonts and heroes, valid colours, readable text contrast, four different heroes. If the AI fails, an offline generator makes the four options instead, so users always get a result.
5. **The section library turns each brief into a page** (`src/Site.jsx`, `src/heroes/`). This is where the quality comes from: the AI chooses, your hand-built sections do the design work.

AI providers are tried in this order: **Gemini → OpenRouter → Ollama → offline**.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run setup:browser      # downloads the browser used to read reference sites (one time)
cp .env.example .env       # then paste in a free Gemini key
npm run dev                # open http://localhost:5173
```

Get a free Gemini key at https://aistudio.google.com/apikey. Without any key the app still works, using offline options.

For production: `npm run build` then `npm start` (serves the app and API on port 8787).

## Deploy free on Render

GitHub keeps the code; Render runs it. Every push to `main` redeploys automatically.

1. Sign in at https://render.com with your GitHub account (no card needed for the free plan).
2. Choose **New → Blueprint**, pick this repo, and Render reads `render.yaml`.
3. When asked, paste your `GEMINI_API_KEY` and set `ALLOWED_ORIGINS` to your app's address (for example `https://app.example.com`). `OPENROUTER_API_KEY` is optional.
4. Wait for the first build (several minutes). Your Fourfold address will look like `https://fourfold-xxxx.onrender.com`.
5. In your app, use that address as `FOURFOLD` (see the next section).

**Free plan limits to plan around**
- It sleeps after 15 minutes without visitors and takes about a minute to wake. Call `GET /api/health` from your app as soon as the user starts the specs step, so it's awake by the time they reach the four options.
- It has 512 MB of memory and a small share of a CPU, so reading reference sites is slow (they're read one at a time). If it runs out of memory, set `READ_REFERENCES=false` in Render; the AI still gets the business details and design notes.

## Use Fourfold inside your app

Open Fourfold at `/?embed` in an iframe. It shows only the four options, with no form or header. Your app sends the details in and gets the chosen design back. This works with any front end (React, Vue, plain HTML), because it only uses `postMessage`. A complete working example is in `examples/host.html`.

```js
const FOURFOLD = 'https://your-fourfold-server.com';
const frame = document.querySelector('#fourfold');   // <iframe id="fourfold">
frame.src = FOURFOLD + '/?embed';

window.addEventListener('message', (e) => {
  if (e.origin !== FOURFOLD) return;
  const msg = e.data;
  if (msg.type === 'fourfold:ready') {
    frame.contentWindow.postMessage({
      type: 'fourfold:generate',
      business: { name, industry, description, audience, tone, goal }, // from your app's specs
      referenceUrls: ['https://...'],                                  // from the user
      designNotes: '...',
      designImage: null,                                               // or a data:image/... URL
    }, FOURFOLD);
  }
  if (msg.type === 'fourfold:resize') frame.style.height = msg.height + 'px';
  if (msg.type === 'fourfold:chosen') saveDesign(msg.brief);         // your code
});
```

| Message | Direction | Meaning |
|---|---|---|
| `fourfold:ready` | Fourfold → your app | Loaded; send your data now |
| `fourfold:generate` | your app → Fourfold | Make four options from these details (`business.name` and `business.description` are required) |
| `fourfold:show` | your app → Fourfold | Show `briefs` you already got by calling `POST /api/options` from your own server |
| `fourfold:status` | Fourfold → your app | `loading`, or `error` with a `message` |
| `fourfold:options` | Fourfold → your app | The four briefs, once shown |
| `fourfold:chosen` | Fourfold → your app | The user picked `brief`. Save it and build the full site from it |
| `fourfold:resize` | Fourfold → your app | Content height in pixels, so the iframe needs no scrollbar |

Clicking a preview opens it full size inside the frame, with **Choose this design** and **Back to options**.

**Lock it to your app before going live.** Set `ALLOWED_ORIGINS=https://your-app.com` in `.env`. Then only your app can put Fourfold in an iframe or call its API from a browser. For an extra check inside the page, build with `VITE_ALLOWED_ORIGINS=https://your-app.com npm run build`.

**Prefer to call it from your server?** `POST /api/options` with the same JSON (minus `type`) returns `{ briefs, provider, references }`. Then send the briefs to the iframe with `fourfold:show`.

## The section library

| Hero | File | Feel |
|---|---|---|
| `orb` | `src/heroes/OrbHero.jsx` | Glossy morphing sphere with an orbit ring. Calm, premium. |
| `blocks` | `src/heroes/BlocksHero.jsx` | Chunky floating shapes. Bold, graphic. |
| `particles` | `src/heroes/ParticlesHero.jsx` | Spiral galaxy of light. Immersive, futuristic. |
| `waves` | `src/heroes/WavesHero.jsx` | Flowing gradient with glossy pebbles. Playful. |

Layouts: `centered`, `split`, `editorial` (in `src/site.css`).

**To add a hero:** create `src/heroes/YourHero.jsx` (it receives `palette`, `motion`, `placement`), register it in `HEROES` in `src/Site.jsx`, add its name to `HEROES` in `shared/brief.js`, and describe it in one line in `server/prompt.js` so the AI knows when to pick it.

**To add a font:** `npm i @fontsource/<name>`, import it in `src/fonts.js`, and add it to `HEADING_FONTS` or `BODY_FONTS` in `shared/brief.js`.

## Free-tier notes

- Free AI limits are small and change often. Gemini's free tier allows only a few requests per minute; OpenRouter's free models allow about 50 requests a day without credits. Each user costs one request here.
- On Gemini's free tier, Google may use what you send to improve its products. Don't send clients' confidential details through it without telling them.
- Model names change. If you see a "model not found" error, set `GEMINI_MODEL` to a current Flash model from https://ai.google.dev/gemini-api/docs/models.

## Security notes

- The reference reader refuses `localhost` and private network addresses, so users can't make your server open internal pages. If you host it publicly, also run it on a machine with nothing sensitive on its network and add a rate limit.
- Uploaded images are limited to 4 MB in the browser and 8 MB per request on the server.

## Next steps

- **Generate the full site from the chosen brief:** send the brief to your builder (for example a Dyad fork) as the starting point for the real multi-page site.
- More heroes and section types (testimonials, pricing, gallery, product viewer).
- Let users tweak a chosen option (swap colours, fonts, hero) before generating.

## Licences

Your code: MIT. three.js, React Three Fiber, drei: MIT. Fonts: SIL Open Font License via Fontsource.
