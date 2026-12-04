/*
 * Tilted 3D device in the case header. Hovering the screen shows a round
 * magnifier lens (2.5×) that follows the pointer.
 */
import { useRef, type MouseEvent } from 'react';
import type { DeviceKind } from '../content/cases';

const ZOOM = 2.5;

export function HeroDevice({ kind, src, mockup, alt }: { kind: DeviceKind; src: string; mockup?: string; alt: string }) {
  const lens = useRef<HTMLSpanElement>(null);
  const bg = `url("${mockup ?? src}")`;

  const move = (e: MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const l = lens.current;
    if (!l) return;
    // The screen is rotated in 3D: map the projected pointer back to layout px.
    const r = el.getBoundingClientRect();
    const W = el.offsetWidth;
    const H = el.offsetHeight;
    const L = l.offsetWidth;
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    l.style.left = `${x - L / 2}px`;
    l.style.top = `${y - L / 2}px`;
    l.style.backgroundSize = `${W * ZOOM}px auto`;
    l.style.backgroundPosition = `${L / 2 - x * ZOOM}px ${L / 2 - y * ZOOM}px`;
    l.style.opacity = '1';
    l.style.transform = `scale(${(r.height / H / (r.width / W)).toFixed(3)}, 1)`;
  };
  const out = () => {
    if (!lens.current) return;
    lens.current.style.opacity = '0';
    lens.current.style.transform = 'scale(.6)';
  };

  // Ready-made mockup image (already tilted, with its shadow): no CSS frame,
  // the lens magnifies the image itself.
  if (mockup) {
    return (
      <div className="hero-device hero-device--img">
        <div className="hero-device__mockup" role="img" aria-label={alt} onMouseMove={move} onMouseLeave={out}>
          <img src={mockup} alt="" />
          <span ref={lens} aria-hidden="true" className="lens lens--mockup" style={{ backgroundImage: bg }} />
        </div>
      </div>
    );
  }

  return (
    <div className={`hero-device hero-device--${kind}`}>
      <div className="hero-device__tilt">
        <div aria-hidden="true" className="hero-device__shadow" />
        <div className="hero-device__frame">
          <div className="hero-device__bezel">
            {kind === 'phone' && <span aria-hidden="true" className="hero-device__notch" />}
            <div className="hero-device__screen" role="img" aria-label={alt} onMouseMove={move} onMouseLeave={out} style={{ backgroundImage: bg }}>
              <span ref={lens} aria-hidden="true" className="lens" style={{ backgroundImage: bg }} />
            </div>
          </div>
          <span aria-hidden="true" className="hero-device__button" />
        </div>
      </div>
    </div>
  );
}
