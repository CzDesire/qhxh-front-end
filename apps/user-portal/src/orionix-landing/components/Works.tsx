import { Cta } from './Cta';
import { Pill } from './Pill';
import type { LandingTeacher } from '../useLandingContent';

type LayoutItem =
  | { type: 'spacer'; span: 1 | 2 | 6 | 7 | 8 }
  | { type: 'project'; index: number; span: 4 | 5; offset?: boolean };

const DESKTOP_LAYOUT: LayoutItem[] = [
  { type: 'spacer', span: 8 },
  { type: 'project', index: 0, span: 4 },
  { type: 'project', index: 1, span: 5 },
  { type: 'spacer', span: 7 },
  { type: 'spacer', span: 6 },
  { type: 'project', index: 2, span: 4 },
  { type: 'spacer', span: 2 },
  { type: 'spacer', span: 1 },
  { type: 'project', index: 3, span: 5, offset: true },
  { type: 'spacer', span: 8 },
  { type: 'project', index: 4, span: 4 },
  { type: 'project', index: 5, span: 4 },
];

function WorkCard({
  project,
  span,
  offset,
}: {
  project: LandingTeacher;
  span: 4 | 5;
  offset?: boolean;
}) {
  return (
    <article
      className={`work-card works-span-${span}${offset ? ' work-card-offset' : ''}`}
      data-reveal
    >
      <div className="work-thumb">
        <div className="work-thumb-media">
          <img src={project.image} alt={project.name} width={832} height={1104} loading="lazy" />
        </div>
      </div>
      <div className="work-meta">
        <div className="work-meta-copy">
          <h3>{project.name}</h3>
          <p>{project.blurb}</p>
        </div>
        <ul className="work-tags">
          {project.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      </div>
    </article>
  );
}

export function Works({ teachers }: { teachers: LandingTeacher[] }) {
  return (
    <section className="works" id="work" aria-labelledby="works-title">
      <div className="section-inner">
        <header className="works-head">
          <div className="works-head-copy">
            <Pill>名师团队</Pill>
            <h2 id="works-title">
              与你同行的名师，
              <br />
              来自牛津剑桥
              <br />
              与一线考场
            </h2>
          </div>
          <Cta href="#book">Book a intro call</Cta>
        </header>

        <div className="works-grid">
          {DESKTOP_LAYOUT.map((item, i) => {
            if (item.type === 'spacer') {
              return (
                <div
                  key={`spacer-${i}`}
                  className={`works-spacer works-span-${item.span}`}
                  aria-hidden="true"
                />
              );
            }
            const project = teachers[item.index];
            if (!project) return null;
            return (
              <WorkCard
                key={project.slug}
                project={project}
                span={item.span}
                offset={item.offset}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
