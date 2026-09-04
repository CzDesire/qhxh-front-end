import { asset } from '../media';
import { SOCIALS } from '../content';
import { Cta } from './Cta';
import { Daisy } from './Daisy';
import { Pill } from './Pill';

export function SiteFooter() {
  return (
    <footer className="site-footer" id="book">
      <div className="footer-cta">
        <div className="footer-cta-copy" data-reveal>
          <Pill>在线咨询</Pill>
          <h2>
            不确定选校路径？
            <br />
            预约顾问一对一沟通
          </h2>
          <Cta href="mailto:hello@orionix.com">预约咨询</Cta>
        </div>
        <div className="footer-cta-media" data-reveal>
          <video
            src={asset('cta.mp4')}
            poster={asset('reel-poster.png')}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />
        </div>
      </div>

      <div className="footer-bar">
        <a className="brand" href="#hero" aria-label="回到首页">
          <Daisy />
        </a>
        <nav className="footer-socials" aria-label="Social">
          {SOCIALS.map((item) => (
            <a key={item.label} href={item.href} target="_blank" rel="noreferrer">
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
