'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { cities } from '@/lib/data';
import { track } from '@/lib/analytics';

const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');

// "Enter your location" from the design. A served city opens the services list for that city
// (the city then carries into the booking form); anywhere else gets a clear "not yet" answer.
export default function LocationSearch() {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [miss, setMiss] = useState('');

  function submit(e) {
    e.preventDefault();
    const q = norm(value);
    if (!q) { setMiss(''); router.push('/services'); return; }
    const city = cities.find((c) => norm(c) === q) || cities.find((c) => norm(c).startsWith(q) || q.startsWith(norm(c)));
    track('location_search', { found: !!city, city: city || undefined });
    if (city) { setMiss(''); router.push(`/services?city=${encodeURIComponent(city)}`); }
    else setMiss(value.trim());
  }

  return (
    <form onSubmit={submit} role="search" aria-label="Find services near you" className="w-full max-w-[460px]">
      <div className="search-box">
        <MapPin size={18} className="shrink-0 text-tx3" aria-hidden="true" />
        <label htmlFor="hero-location" className="sr-only-x">Your city</label>
        <input id="hero-location" list="served-cities" value={value} onChange={(e) => { setValue(e.target.value); setMiss(''); }} placeholder="Enter your location" autoComplete="address-level2" maxLength={60} />
        <datalist id="served-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist>
        <button className="btn btn-sm px-5 max-[359px]:px-3.5">Search</button>
      </div>
      <p role="status" className={`text-[13.5px] leading-relaxed text-tx2 ${miss ? 'mt-2' : ''}`}>
        {miss && <>We are not in “{miss}” yet. We serve {cities.join(', ')}.</>}
      </p>
    </form>
  );
}
