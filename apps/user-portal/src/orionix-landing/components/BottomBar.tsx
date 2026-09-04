import { useEffect, useState } from 'react';

const TAGLINE = ['Designing brands, products, and campaigns', 'built for a digital-first world.'];

function splitChars(text: string, line: number) {
  return text.split('').map((ch, i) => (
    <span className="char" key={`${line}-${i}`} style={{ animationDelay: `${0.55 + i * 0.012}s` }}>
      {ch === ' ' ? '\u00a0' : ch}
    </span>
  ));
}

function pacificClock() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Los_Angeles',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hour}:${minute}`;
}

export function BottomBar() {
  const [time, setTime] = useState(pacificClock);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setTime(pacificClock()), 1000);
    return () => window.clearInterval(id);
  }, []);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText('hello@orionix.com');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="bottom-bar">
      <div className="meta timezone">
        <span>GMT-7</span>
        <strong>{time}</strong>
      </div>

      <p className="tagline">
        {TAGLINE.map((line, i) => (
          <span className="tagline-line" key={line}>
            {splitChars(line, i)}
          </span>
        ))}
      </p>

      <button
        className="meta email"
        type="button"
        onClick={copyEmail}
        aria-label="Copy to Clipboard"
      >
        <span>hello</span>
        <span className="email-at">@</span>
        <strong>orionix.com</strong>
        <span className="email-copy">{copied ? 'copied' : 'copy'}</span>
      </button>
    </div>
  );
}
