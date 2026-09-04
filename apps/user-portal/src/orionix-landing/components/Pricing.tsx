import { PLANS } from '../content';
import { Cta } from './Cta';
import { Pill } from './Pill';

function PlanMark({ featured }: { featured: boolean }) {
  if (featured) {
    return (
      <svg className="plan-mark" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <g fill="#ff0000">
          {Array.from({ length: 4 }, (_, y) =>
            Array.from({ length: 4 }, (_, x) => (
              <circle key={`${x}-${y}`} cx={5 + x * 6} cy={5 + y * 6} r="1.65" />
            )),
          )}
        </g>
      </svg>
    );
  }

  return (
    <svg className="plan-mark" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <g fill="currentColor">
        <circle cx="9" cy="9" r="3.1" />
        <circle cx="19" cy="9" r="3.1" />
        <circle cx="9" cy="19" r="3.1" />
        <circle cx="19" cy="19" r="3.1" />
      </g>
    </svg>
  );
}

export function Pricing() {
  return (
    <section className="pricing" id="pricing" aria-labelledby="pricing-title">
      <div className="section-inner">
        <header className="section-head section-head-center" data-reveal>
          <Pill>Pricing</Pill>
          <h2 id="pricing-title">
            Choose a plan
            <br />
            that fits your needs
          </h2>
        </header>

        <div className="pricing-grid">
          {PLANS.map((plan) => (
            <article
              className={`plan-card${plan.featured ? ' is-featured' : ''}`}
              key={plan.id}
              data-reveal
            >
              <header className="plan-head">
                <PlanMark featured={plan.featured} />
                <h3>{plan.name}</h3>
                <p>{plan.body}</p>
              </header>
              <ul className="plan-features">
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <div className="plan-foot">
                <p className="plan-price">
                  <strong>{plan.price}</strong>
                  <span>{plan.unit}</span>
                </p>
                <Cta href="#book" variant={plan.featured ? 'light' : 'dark'}>
                  {plan.cta}
                </Cta>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
