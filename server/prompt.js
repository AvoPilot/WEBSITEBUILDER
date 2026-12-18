import { DIRECTIONS, HEROES, LAYOUTS, MOTIONS, RADII, HEADING_FONTS, BODY_FONTS } from '../shared/brief.js';

export function buildPrompt(business, analysis, designNotes) {
  const refs = analysis
    .filter((a) => !a.error)
    .map(
      (a, i) =>
        `Reference ${i + 1}: ${a.url}\n  title: ${a.title}\n  headline: ${a.headline}\n  colours (most used first): ${a.colors.join(', ')}\n  fonts: ${a.fonts.join(', ')}`
    )
    .join('\n');

  return `You are a senior brand and web designer at a top agency. Design FOUR clearly different homepage directions for this business.

BUSINESS
Name: ${business.name || ''}
Industry: ${business.industry || ''}
What they do: ${business.description || ''}
Audience: ${business.audience || ''}
Tone: ${business.tone || ''}
Main goal of the site: ${business.goal || ''}

REFERENCE WEBSITES THE CLIENT LIKES (screenshots attached in the same order)
${refs || 'None given.'}

CLIENT DESIGN NOTES
${designNotes || 'None.'}
${business.hasDesignImage ? 'The last attached image is the client\'s own logo or design. Respect its colours.' : ''}

RULES
- Return exactly 4 options, one per direction, in this order: ${DIRECTIONS.map((d) => d.id).join(', ')}.
- Learn from the references (mood, colour, type, spacing) but do not copy them.
- Each option must feel distinct: different palette, different fonts, different mood.
- Colours are 6-digit hex. Text must be easy to read on the background.
- primary = buttons and key highlights, accent = 3D scene and decoration.
- Copy must be specific to this business, short and punchy. Headline max 8 words. No lorem ipsum, no emojis.
- Allowed values:
  hero: ${HEROES.join(' | ')}  (orb = glossy morphing sphere, particles = galaxy of light, blocks = floating 3D shapes, waves = flowing colour gradient)
  layout: ${LAYOUTS.join(' | ')}
  motion: ${MOTIONS.join(' | ')}
  radius: ${RADII.join(' | ')}
  fonts.heading: ${HEADING_FONTS.join(' | ')}
  fonts.body: ${BODY_FONTS.join(' | ')}

Reply with JSON only, in this shape:
{"options":[{"direction":"","name":"2-3 word option name","rationale":"one sentence on why this fits the business",
"hero":"","layout":"","motion":"","radius":"",
"palette":{"background":"#","surface":"#","text":"#","muted":"#","primary":"#","accent":"#"},
"fonts":{"heading":"","body":""},
"copy":{"brand":"","eyebrow":"","headline":"","subheadline":"","cta":"","secondaryCta":"",
"features":[{"title":"","text":""},{"title":"","text":""},{"title":"","text":""}],
"ctaBand":{"title":"","text":""}}}]}`;
}
