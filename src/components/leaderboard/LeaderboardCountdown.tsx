import { useEffect, useState } from 'react';

export interface CountdownParts {
  ended: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

function computeCountdown(endsAt: string): CountdownParts {
  const totalMs = new Date(endsAt).getTime() - Date.now();
  if (totalMs <= 0) {
    return { ended: true, days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 };
  }
  const days = Math.floor(totalMs / 86_400_000);
  const hours = Math.floor((totalMs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const seconds = Math.floor((totalMs % 60_000) / 1000);
  return { ended: false, days, hours, minutes, seconds, totalMs };
}

export function useSeasonCountdown(endsAt: string | null | undefined): CountdownParts {
  const [parts, setParts] = useState<CountdownParts>(() =>
    endsAt ? computeCountdown(endsAt) : { ended: true, days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 },
  );

  useEffect(() => {
    if (!endsAt) return;
    const tick = () => setParts(computeCountdown(endsAt));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [endsAt]);

  return parts;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function formatSeasonEndLabel(endsAt: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(endsAt));
}

export function CountdownDisplay({ endsAt, parts }: { endsAt: string; parts: CountdownParts }) {
  if (parts.ended) {
    return <p className="leaderboard-countdown__ended">Season ended — rewards processing soon</p>;
  }

  const units = [
    { label: 'Days', value: parts.days },
    { label: 'Hrs', value: parts.hours },
    { label: 'Min', value: parts.minutes },
    { label: 'Sec', value: parts.seconds },
  ];

  return (
    <div className="leaderboard-countdown" role="timer" aria-live="polite">
      <p className="leaderboard-countdown__label">Ends {formatSeasonEndLabel(endsAt)}</p>
      <div className="leaderboard-countdown__grid">
        {units.map((u) => (
          <div key={u.label} className="leaderboard-countdown__unit">
            <span className="leaderboard-countdown__value">
              {u.label === 'Days' ? u.value : pad(u.value)}
            </span>
            <span className="leaderboard-countdown__unit-label">{u.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
