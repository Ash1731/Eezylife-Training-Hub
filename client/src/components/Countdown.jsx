import { useEffect, useState } from 'react';

const DAY = 86400000;
const HOUR = 3600000;
const MIN = 60000;

export default function Countdown({ date, status }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  if (status === 'completed') {
    return <span className="countdown">Done</span>;
  }

  const target = new Date(date).getTime();
  const diff = target - now;

  if (status === 'missed') {
    return <span className="countdown overdue">Window closed</span>;
  }
  if (diff <= 0) {
    return <span className="countdown urgent">Due today</span>;
  }

  const d = Math.floor(diff / DAY);
  const h = Math.floor((diff % DAY) / HOUR);
  const m = Math.floor((diff % HOUR) / MIN);
  const urgent = diff <= 3 * DAY;

  return (
    <span className={`countdown${urgent ? ' urgent' : ''}`}>
      {d > 0 ? `${d}d ${h}h left` : `${h}h ${m}m left`}
    </span>
  );
}
