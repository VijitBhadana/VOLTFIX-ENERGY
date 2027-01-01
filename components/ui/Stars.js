import { Star } from 'lucide-react';

/** "★ 4.5 (12)", or nothing before the first rating. */
export const Rating = ({ stars, n }) => (stars ? <span className="inline-flex items-center gap-1 whitespace-nowrap"><Star size={14} fill="currentColor" className="text-[#f5c451]" aria-hidden="true" /><span className="sr-only-x">Rated </span>{stars}<span className="sr-only-x"> of 5</span>{n > 0 && ` (${n})`}</span> : null);

/** Five stars to choose from: radio buttons underneath, so arrow keys and screen readers work. */
export function StarPicker({ value, onChange }) {
  return (<fieldset className="stars"><legend className="sr-only-x">Your rating</legend>{[1, 2, 3, 4, 5].map((n) => (
    <label key={n}><input type="radio" name="stars" value={n} checked={value === n} onChange={() => onChange(n)} /><Star size={28} aria-hidden="true" fill={n <= value ? 'currentColor' : 'none'} /><span className="sr-only-x">{n} star{n > 1 ? 's' : ''}</span></label>))}</fieldset>);
}
