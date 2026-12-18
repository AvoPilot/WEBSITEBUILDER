import { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import OrbHero from './heroes/OrbHero.jsx';
import ParticlesHero from './heroes/ParticlesHero.jsx';
import BlocksHero from './heroes/BlocksHero.jsx';
import WavesHero from './heroes/WavesHero.jsx';
import './site.css';

const HEROES = { orb: OrbHero, particles: ParticlesHero, blocks: BlocksHero, waves: WavesHero };
const RADIUS = { sharp: ['0px', '0px'], soft: ['10px', '18px'], round: ['999px', '28px'] };

const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function HeroCanvas({ brief, placement, preview }) {
  const Hero = HEROES[brief.hero] || OrbHero;
  return (
    <Canvas
      className="s-canvas"
      camera={{ position: [0, 0, 6], fov: 40 }}
      dpr={preview ? 1 : [1, 2]}
      frameloop={reducedMotion ? 'demand' : 'always'}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      resize={{ offsetSize: true }} // measure without CSS scaling, so scaled previews stay sharp
    >
      <Suspense fallback={null}>
        <Hero palette={brief.palette} motion={brief.motion} placement={placement} />
      </Suspense>
    </Canvas>
  );
}

// Renders one design brief as a complete landing page.
export default function Site({ brief, preview = false }) {
  const { palette: p, fonts, copy, layout } = brief;
  const [btnRadius, boxRadius] = RADIUS[brief.radius] || RADIUS.soft;
  const style = useMemo(
    () => ({
      '--bg': p.background,
      '--surface': p.surface,
      '--text': p.text,
      '--muted': p.muted,
      '--primary': p.primary,
      '--on-primary': p.onPrimary,
      '--accent': p.accent,
      '--font-heading': `'${fonts.heading}', Georgia, serif`,
      '--font-body': `'${fonts.body}', system-ui, sans-serif`,
      '--btn-radius': btnRadius,
      '--box-radius': boxRadius,
    }),
    [p, fonts, btnRadius, boxRadius]
  );
  const placement = layout === 'centered' && brief.hero !== 'waves' ? 'top' : 'center';
  const year = new Date().getFullYear();

  return (
    <div className={`site layout-${layout} hero-${brief.hero}`} style={style}>
      <header className="s-nav">
        <span className="s-brand">{copy.brand}</span>
        <nav className="s-links" aria-label="Main">
          <a href="#about">About</a>
          <a href="#services">Services</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="s-btn s-btn-small" href="#contact">{copy.cta}</a>
      </header>

      <section className="s-hero">
        <div className="s-stage">
          <HeroCanvas brief={brief} placement={placement} preview={preview} />
        </div>
        <div className="s-hero-text">
          <span className="s-tag">{copy.eyebrow}</span>
          <h1>{copy.headline}</h1>
          <p className="s-sub">{copy.subheadline}</p>
          <div className="s-actions">
            <a className="s-btn" href="#contact">{copy.cta}</a>
            <a className="s-ghost" href="#about">{copy.secondaryCta}</a>
          </div>
        </div>
      </section>

      <section className="s-features" id="services">
        {copy.features.map((f) => (
          <article key={f.title} className="s-feature">
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </article>
        ))}
      </section>

      <section className="s-band" id="contact">
        <div>
          <h2>{copy.ctaBand.title}</h2>
          <p>{copy.ctaBand.text}</p>
        </div>
        <a className="s-btn" href="#contact">{copy.cta}</a>
      </section>

      <footer className="s-footer">
        <span>{copy.brand}</span>
        <span>© {year}</span>
      </footer>
    </div>
  );
}
