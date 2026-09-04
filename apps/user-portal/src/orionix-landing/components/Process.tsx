import { STEPS } from '../content';
import { Pill } from './Pill';

export function Process() {
  return (
    <section className="process" id="about" aria-labelledby="process-title">
      <div className="section-inner">
        <header className="section-head section-head-center" data-reveal>
          <Pill>How we work</Pill>
          <h2 id="process-title">
            From Complexity to
            <br />
            Clarity in 3 Steps
          </h2>
        </header>

        <div className="process-grid">
          {STEPS.map((step, i) => (
            <article className="process-card" key={step.title} data-reveal>
              <div className="process-thumb">
                <img src={step.image} alt="" width={816} height={536} loading="lazy" />
              </div>
              <div className="process-copy">
                <span className="process-num">0{i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
