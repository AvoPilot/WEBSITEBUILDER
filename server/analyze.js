// Opens each reference website in a headless browser, takes a screenshot and
// reads its real colours and fonts. No AI and no cost.
import { chromium } from 'playwright';

let browserPromise;
function getBrowser() {
  if (!browserPromise) {
    const executablePath = process.env.CHROME_PATH || undefined; // optional: use an installed Chrome
    browserPromise = chromium
      .launch({ headless: true, executablePath, args: ['--disable-dev-shm-usage', '--disable-gpu', '--no-zygote'] })
      .catch((err) => {
      browserPromise = undefined;
      throw err;
    });
  }
  return browserPromise;
}

function isSafeUrl(raw) {
  try {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    // Don't let users point the server at your own machine or private network.
    const h = u.hostname;
    if (h === 'localhost' || h.endsWith('.local') || /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || h === '[::1]') return false;
    return true;
  } catch {
    return false;
  }
}

// Runs inside the page: counts colours by how much screen area uses them.
function readStyles() {
  const area = new Map();
  const add = (color, weight) => {
    if (!color || color === 'transparent' || /rgba\(.*,\s*0\)$/.test(color)) return;
    area.set(color, (area.get(color) || 0) + weight);
  };
  const fonts = new Map();
  const els = Array.from(document.querySelectorAll('body, body *')).slice(0, 2500);
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.top > 3000) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const a = Math.min(r.width * r.height, 1280 * 900);
    add(cs.backgroundColor, a);
    if (el.childNodes.length && Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())) {
      add(cs.color, a * 0.15);
      const f = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      fonts.set(f, (fonts.get(f) || 0) + 1);
    }
  }
  const h1 = document.querySelector('h1');
  return {
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.content || '',
    headline: h1?.innerText?.slice(0, 160) || '',
    headingFont: h1 ? getComputedStyle(h1).fontFamily.split(',')[0].replace(/["']/g, '') : '',
    colors: [...area.entries()].sort((x, y) => y[1] - x[1]).map(([c]) => c).slice(0, 8),
    fonts: [...fonts.entries()].sort((x, y) => y[1] - x[1]).map(([f]) => f).slice(0, 4),
  };
}

const toHex = (c) => {
  const m = c.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  return m ? '#' + [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, '0')).join('') : null;
};

export async function analyzeUrl(url) {
  if (!isSafeUrl(url)) return { url, error: 'Only public http(s) websites can be read.' };
  let context;
  try {
    const browser = await getBrowser();
    context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForTimeout(2500); // let fonts, animations and hero images settle
    const styles = await page.evaluate(readStyles);
    const shot = await page.screenshot({ type: 'jpeg', quality: 60 });
    return {
      url,
      ...styles,
      colors: [...new Set(styles.colors.map(toHex).filter(Boolean))].slice(0, 6),
      screenshot: `data:image/jpeg;base64,${shot.toString('base64')}`,
    };
  } catch (err) {
    return { url, error: `Could not read this site: ${err.message.split('\n')[0]}` };
  } finally {
    await context?.close().catch(() => {});
  }
}

// One site at a time keeps memory low on small free servers (Render free = 512 MB).
// Set READ_REFERENCES=false to skip reading sites entirely.
export async function analyzeAll(urls) {
  if (process.env.READ_REFERENCES === 'false') return [];
  const list = (urls || []).map((u) => String(u).trim()).filter(Boolean).slice(0, 3);
  const results = [];
  for (const url of list) results.push(await analyzeUrl(url));
  return results;
}
