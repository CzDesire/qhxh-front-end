import { ARTICLES } from '../content';
import { Cta } from './Cta';
import { Pill } from './Pill';

export function Insights() {
  return (
    <section className="insights" id="blog" aria-labelledby="insights-title">
      <div className="section-inner">
        <header className="section-head section-head-split">
          <div className="section-head-copy">
            <Pill>Insights</Pill>
            <h2 id="insights-title">
              Ideas, Insights
              <br />& Perspectives
            </h2>
          </div>
          <Cta href="#blog">View all Articles</Cta>
        </header>

        <div className="insights-grid">
          {ARTICLES.map((article) => (
            <article className="article-card" key={article.title} data-reveal>
              <div className="article-thumb">
                <img src={article.image} alt="" width={816} height={536} loading="lazy" />
              </div>
              <div className="article-copy">
                <time>{article.date}</time>
                <h3>{article.title}</h3>
                <p>{article.blurb}</p>
                <span className="article-tag">{article.tag}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
