import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SERVICES } from '../content';

gsap.registerPlugin(ScrollTrigger);

// The wheel sits at the left edge of the section (see .services-wheel in
// page.css) and turns one DIAL_STEP per service while the section scrolls.
const DIAL_STEP = 30;

export function Services() {
  const root = useRef<HTMLElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);

  useLayoutEffect(() => {
    const el = root.current;
    const wheel = wheelRef.current;
    if (!el || !wheel) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 810px)', () => {
        if (reduced) return undefined;
        const last = SERVICES.length - 1;
        const apply = (progress: number) => {
          wheel.style.transform = `rotate(${(-last * DIAL_STEP * progress).toFixed(4)}deg)`;
          const next = Math.max(0, Math.min(last, Math.round(progress * last)));
          if (next !== activeRef.current) {
            activeRef.current = next;
            setActive(next);
          }
        };
        const st = ScrollTrigger.create({
          trigger: el.querySelector('.services-track'),
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => apply(self.progress),
          onRefresh: (self) => apply(self.progress),
        });
        return () => st.kill();
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="services" id="services" ref={root} aria-label="Services">
      <div className="services-track">
        <div className="services-stage" aria-hidden="true">
          <div className="services-stage-inner">
            <div className="services-wheel" ref={wheelRef}>
              <div className="services-wheel-ring" />
              {SERVICES.map((item, i) => (
                <div
                  key={item.num}
                  className={i === active ? 'services-step is-active' : 'services-step'}
                  style={{ transform: `rotate(${i * DIAL_STEP}deg)` }}
                >
                  <span className="services-step-dot">
                    <span className="services-step-dot-inner" />
                  </span>
                  <span className="services-step-num">{item.num}</span>
                </div>
              ))}
            </div>
            <div className="services-illus">
              {SERVICES.map((item, i) => (
                <div
                  key={item.num}
                  className={i === active ? 'services-illus-item is-active' : 'services-illus-item'}
                >
                  <img src={item.image} alt="" width={600} height={600} decoding="async" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="services-list">
          {SERVICES.map((item, i) => (
            <article key={item.num} className="services-item">
              <div
                className={i === active ? 'services-item-inner is-active' : 'services-item-inner'}
              >
                <h2>{item.name}</h2>
                <p className="services-body">{item.body}</p>
                <ul className="work-tags">
                  {item.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </div>
              <div className="services-item-figure">
                <img
                  src={item.image}
                  alt=""
                  width={600}
                  height={600}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
