import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { STATS, VOICES } from '../content';
import { Pill } from './Pill';

gsap.registerPlugin(ScrollTrigger);

const RAY_OPACITIES = [0.04, 0.1, 0.2, 0.3, 0.4, 0.5, 0.7, 0.5, 0.4, 0.3, 0.2, 0.1, 0.04];

export function Voices() {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const numbers = root.current?.querySelectorAll<HTMLElement>('[data-count]');
    if (!numbers?.length) return undefined;

    const ctx = gsap.context(() => {
      numbers.forEach((el) => {
        const target = Number(el.dataset.count);
        const obj = { val: 0 };
        const tween = gsap.to(obj, {
          val: target,
          duration: reduced ? 0 : 1.4,
          ease: 'power2.out',
          paused: true,
          onUpdate: () => {
            el.textContent = String(Math.round(obj.val));
          },
        });

        ScrollTrigger.create({
          trigger: el,
          start: 'top 95%',
          once: true,
          onEnter: () => tween.play(),
        });
        if (el.getBoundingClientRect().top < window.innerHeight * 0.95) {
          tween.play();
        }
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="voices" id="voices" ref={root} aria-labelledby="voices-title">
      <div className="section-inner">
        <header className="section-head section-head-center" data-reveal>
          <Pill>学员心声</Pill>
          <h2 id="voices-title">
            他们走过的提分之路，
            <span className="voices-title-break">再变成你的下一程</span>
          </h2>
        </header>

        <div className="voices-stage">
          <div className="voices-rays" aria-hidden="true">
            {RAY_OPACITIES.map((opacity, i) => (
              <span key={i} style={{ opacity }} />
            ))}
          </div>

          <div className="voices-fan">
            {VOICES.map((voice, i) => (
              <article className={`voice-card voice-card-${i + 1}`} key={voice.name}>
                <div className="voice-card-frame">
                  <div className="voice-card-inner">
                    <div className="voice-card-bg" aria-hidden="true">
                      <img src={voice.image} alt="" />
                    </div>
                    <div className="voice-card-photo">
                      <img src={voice.image} alt="" width={232} height={232} />
                    </div>
                    <div className="voice-card-copy">
                      <p className="voice-quote">“{voice.quote}”</p>
                      <div className="voice-divider" />
                      <div className="voice-person">
                        <strong>{voice.name}</strong>
                        <span>{voice.role}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="stats" data-reveal>
          {STATS.map((stat) => (
            <div className="stat" key={stat.label}>
              <p className="stat-value">
                <span data-count={stat.value}>0</span>
                <span className="stat-suffix">{stat.suffix}</span>
              </p>
              <p className="stat-label">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
