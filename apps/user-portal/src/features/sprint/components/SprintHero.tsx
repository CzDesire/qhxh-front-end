import { useNavigate } from 'react-router-dom';

const STEPS = ['上传作业', '指定老师', '拿绑定答案'];

interface SprintHeroProps {
  showCta?: boolean;
}

export function SprintHero({ showCta = true }: SprintHeroProps) {
  const navigate = useNavigate();

  return (
    <section className="sprint-hero">
      <div className="sprint-hero-noise" aria-hidden="true" />
      <div className="sprint-hero-glow" aria-hidden="true" />
      <div className="sprint-hero-inner">
        <div className="sprint-hero-kicker">GPA SPRINT</div>
        <h1 className="sprint-hero-title">满绩冲刺</h1>
        <p className="sprint-hero-sub">把卡住的那张卷，交给一位看得见的老师。</p>
        <div className="sprint-hero-steps">
          {STEPS.map((label, i) => (
            <div key={label} className="sprint-hero-step">
              <span className="sprint-hero-step-index">{i + 1}</span>
              <span>{label}</span>
            </div>
          ))}
        </div>
        {showCta ? (
          <button type="button" className="sprint-hero-cta" onClick={() => navigate('/sprint/new')}>
            上传作业
          </button>
        ) : null}
      </div>
    </section>
  );
}
