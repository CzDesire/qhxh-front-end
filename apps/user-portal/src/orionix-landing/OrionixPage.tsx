import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Hero } from './components/Hero';
import { Nav } from './components/Nav';
import { Clients } from './components/Clients';
import { Works } from './components/Works';
import { useLandingContent } from './useLandingContent';
import { Services } from './components/Services';
import { Voices } from './components/Voices';
import { FAQ } from './components/FAQ';
import { SiteFooter } from './components/SiteFooter';
import { Cursor } from './components/Cursor';
import { Reveals } from './components/Reveals';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource/geist-mono/500.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import 'lenis/dist/lenis.css';
import './index.css';
import './page.css';

gsap.registerPlugin(ScrollTrigger);

export default function OrionixPage() {
  const { heroImage, teachers, consult } = useLandingContent();

  useEffect(() => {
    const root = document.querySelector('.orionix-page');
    const lenis = new Lenis({ lerp: 0.08 });
    const onScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onScroll);
    const ticker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    const onClick = (event: MouseEvent) => {
      const link = (event.target as HTMLElement).closest(
        'a[href^="#"]',
      ) as HTMLAnchorElement | null;
      if (!link) return;
      const id = link.getAttribute('href');
      if (!id || id.length < 2) return;
      const target = (root ?? document).querySelector(id);
      if (!target) return;
      event.preventDefault();
      lenis.scrollTo(target as HTMLElement, { offset: -8 });
    };
    document.addEventListener('click', onClick);

    const onVisibility = () => {
      if (document.hidden) lenis.stop();
      else lenis.start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    requestAnimationFrame(refresh);

    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('load', refresh);
      lenis.off('scroll', onScroll);
      gsap.ticker.remove(ticker);
      gsap.ticker.lagSmoothing(500);
      ScrollTrigger.getAll().forEach((st) => st.kill());
      lenis.destroy();
    };
  }, []);

  return (
    <div className="orionix-page">
      <Nav />
      <main className="page">
        <Hero image={heroImage} />
        <Clients />
        <Works teachers={teachers} />
        <Services />
        <Voices />
        <FAQ />
        <SiteFooter consult={consult} />
        <Reveals />
        <Cursor />
      </main>
    </div>
  );
}
