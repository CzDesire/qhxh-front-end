import { ACHIEVEMENTS } from '../content';
import { Ticker } from './Ticker';
import { Pill } from './Pill';

type Achievement = (typeof ACHIEVEMENTS)[number];

const ROW_1: Achievement[] = [ACHIEVEMENTS[0], ACHIEVEMENTS[1], ACHIEVEMENTS[2]];
const ROW_2: Achievement[] = [ACHIEVEMENTS[3], ACHIEVEMENTS[4], ACHIEVEMENTS[5]];
const ROW_3: Achievement[] = [ACHIEVEMENTS[0], ACHIEVEMENTS[6], ACHIEVEMENTS[7]];

function AchievementMark({ item }: { item: Achievement }) {
  return (
    <div className="client-logo">
      <div className="achievement-mark">
        <img src={item.wreath} alt="" width={80} height={80} decoding="async" />
        <div className="achievement-copy">
          <strong>{item.value}</strong>
          <span>{item.label}</span>
        </div>
      </div>
    </div>
  );
}

function AchievementRow({ items }: { items: Achievement[] }) {
  return items.map((item, index) => <AchievementMark key={`${item.label}-${index}`} item={item} />);
}

export function Clients() {
  return (
    <section className="clients" id="logos" aria-labelledby="clients-title">
      <div className="clients-inner">
        <header className="clients-header">
          <Pill>教学成果</Pill>
          <h2 id="clients-title">
            用成绩说话，
            <br />
            让名校可见
          </h2>
        </header>

        <div className="clients-logos">
          <Ticker speed={35}>
            <AchievementRow items={ROW_1} />
          </Ticker>
          <Ticker speed={35} reverse>
            <AchievementRow items={ROW_2} />
          </Ticker>
          <Ticker speed={35}>
            <div className="client-logo-group">
              <AchievementRow items={ROW_3} />
            </div>
          </Ticker>
        </div>
      </div>
    </section>
  );
}
