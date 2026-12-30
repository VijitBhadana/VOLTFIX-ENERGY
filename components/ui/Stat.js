import { Sk } from './Skeleton';

/** A figure under its label. --ch, its number of characters, lets it shrink until it fits a narrow card (.stat in globals.css). */
export const Stat = ({ label, value, note, tone = '', className = 'static', style }) => (
  <div className={`card stat ${className}`} style={style}>
    <p className="text-[13px] leading-5 text-tx2">{label}</p>
    <p className={`stat-v ${tone}`} style={{ '--ch': String(value).length }}>{value}</p>
    {note && <p className="hint">{note}</p>}
  </div>
);

export const StatLoading = ({ note = true }) => (
  <div className="card static">
    <Sk className="my-1 h-3 w-4/5" /><Sk className="my-[7px] h-[21px] w-3/5" />{note && <Sk className="mb-1 mt-[7px] h-3 w-full" />}
  </div>
);
