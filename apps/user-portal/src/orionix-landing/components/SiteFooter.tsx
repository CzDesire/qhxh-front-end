import { useState } from 'react';
import { BrandLogo } from '@qhxh/ui';
import { asset } from '../media';
import { SOCIALS } from '../content';
import type { LandingConsult } from '../useLandingContent';
import { ConsultModal } from './ConsultModal';
import { Cta } from './Cta';
import { Pill } from './Pill';

type SiteFooterProps = {
  consult: LandingConsult;
};

export function SiteFooter({ consult }: SiteFooterProps) {
  const [consultOpen, setConsultOpen] = useState(false);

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
          <Cta onClick={() => setConsultOpen(true)} ariaHasPopup="dialog">
            预约咨询
          </Cta>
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
          <BrandLogo size={32} />
        </a>
        <nav className="footer-socials" aria-label="Social">
          {SOCIALS.map((item) => (
            <a key={item.label} href={item.href} target="_blank" rel="noreferrer">
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      <ConsultModal open={consultOpen} onOpenChange={setConsultOpen} consult={consult} />
    </footer>
  );
}
