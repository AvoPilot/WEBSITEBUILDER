// Free AI providers, tried in order. If one fails or hits its free limit,
// the next one is used. If all fail, the app still answers with offline options.

function parseJson(text) {
  const cleaned = String(text || '').replace(/^```(json)?/m, '').replace(/```\s*$/m, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  const obj = JSON.parse(cleaned.slice(start, end + 1));
  if (!Array.isArray(obj.options) || obj.options.length === 0) throw new Error('AI reply had no options');
  return obj.options;
}

const splitDataUrl = (url) => {
  const m = /^data:(image\/[a-z+]+);base64,(.+)$/.exec(url || '');
  return m ? { mimeType: m[1], data: m[2] } : null;
};

async function postJson(url, headers, body, timeoutMs = 90000) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || res.statusText;
    throw new Error(`${res.status} ${msg}`.slice(0, 200));
  }
  return data;
}

// Google Gemini (free tier from https://aistudio.google.com). Can see the screenshots.
async function gemini(prompt, images) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY not set');
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash';
  const parts = [{ text: prompt }];
  for (const img of images) {
    const p = splitDataUrl(img);
    if (p) parts.push({ inline_data: { mime_type: p.mimeType, data: p.data } });
  }
  const data = await postJson(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    { 'x-goog-api-key': key },
    { contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', temperature: 1 } }
  );
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('');
  return { provider: `gemini (${model})`, options: parseJson(text) };
}

// OpenRouter free models (https://openrouter.ai). Text only here, so it gets the
// colours and fonts read from the references instead of the screenshots.
async function openrouter(prompt) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error('OPENROUTER_API_KEY not set');
  const model = process.env.OPENROUTER_MODEL || 'openrouter/free';
  const data = await postJson(
    'https://openrouter.ai/api/v1/chat/completions',
    { authorization: `Bearer ${key}` },
    { model, messages: [{ role: 'user', content: prompt }], temperature: 1 }
  );
  return { provider: `openrouter (${data.model || model})`, options: parseJson(data?.choices?.[0]?.message?.content) };
}

// Ollama on your own computer (https://ollama.com). Free and private, needs a decent GPU.
async function ollama(prompt) {
  const model = process.env.OLLAMA_MODEL;
  if (!model) throw new Error('OLLAMA_MODEL not set');
  const host = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
  const data = await postJson(`${host}/api/chat`, {}, { model, stream: false, format: 'json', messages: [{ role: 'user', content: prompt }] }, 180000);
  return { provider: `ollama (${model})`, options: parseJson(data?.message?.content) };
}

export async function generateOptions(prompt, images) {
  const errors = [];
  for (const run of [() => gemini(prompt, images), () => openrouter(prompt), () => ollama(prompt)]) {
    try {
      return { ...(await run()), errors };
    } catch (err) {
      errors.push(err.message);
    }
  }
  return { provider: null, options: null, errors };
}
