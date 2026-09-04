import { useState } from 'react';
import { FAQS } from '../content';
import { Pill } from './Pill';

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="faq" id="faq" aria-labelledby="faq-title">
      <div className="section-inner faq-inner">
        <header className="section-head" data-reveal>
          <Pill>FAQ</Pill>
          <h2 id="faq-title">
            申请路上
            <br />
            这些最常被问到
          </h2>
        </header>

        <div className="faq-list">
          {FAQS.map((item, i) => {
            const expanded = open === i;
            return (
              <article className={`faq-item${expanded ? ' is-open' : ''}`} key={item.q}>
                <button
                  type="button"
                  className="faq-q"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : i)}
                >
                  <span className="faq-num">{i + 1}</span>
                  <span className="faq-q-text">{item.q}</span>
                  <span className="faq-icon" aria-hidden="true" />
                </button>
                <div className="faq-a" hidden={!expanded}>
                  <p>{item.a}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
