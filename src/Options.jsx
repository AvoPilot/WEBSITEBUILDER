import { useEffect, useRef, useState } from 'react';
import Site from './Site.jsx';
import './app.css';

// Shows a 1280 × 800 page scaled down to fit the card.
export function Preview({ brief }) {
  const box = useRef();
  const [scale, setScale] = useState(0.4);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / 1280));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="preview" ref={box} style={{ height: 800 * scale }}>
      <div className="preview-inner" style={{ transform: `scale(${scale})` }} aria-hidden="true" inert>
        <Site brief={brief} preview />
      </div>
    </div>
  );
}

export function OptionCard({ brief, index, onChoose, onPreview = onChoose, actionLabel = 'Use this design' }) {
  const swatches = ['background', 'text', 'primary', 'accent'];
  return (
    <article className="option">
      <button className="option-preview" onClick={onPreview} aria-label={`Open option ${index + 1}, ${brief.name}`}>
        <Preview brief={brief} />
      </button>
      <div className="option-meta">
        <div className="option-head">
          <h3>{brief.name}</h3>
          <div className="swatches" aria-label="Colours">
            {swatches.map((k) => (
              <span key={k} title={`${k} ${brief.palette[k]}`} style={{ background: brief.palette[k] }} />
            ))}
          </div>
        </div>
        <p>{brief.rationale}</p>
        <div className="option-foot">
          <span className="fonts">{brief.fonts.heading} with {brief.fonts.body}</span>
          <button className="btn" onClick={onChoose}>{actionLabel}</button>
        </div>
      </div>
    </article>
  );
}

