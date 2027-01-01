'use client';
import { useState } from 'react';

/** A button that asks once more before it acts. `act` returns an error text, or nothing when it worked. */
export default function Ask({ children, question, yes, no = 'No', act, className = 'btn btn-ghost btn-sm' }) {
  const [asked, setAsked] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState(null);
  if (!asked) return <button type="button" className={className} onClick={() => setAsked(true)}>{children}</button>;
  const go = async () => { setBusy(true); const e = await act(); setErr(e || null); setBusy(false); if (!e) setAsked(false); };
  return (<div className="w-full" role="group" aria-label={question}><p className="mb-3 text-[15px] text-white">{question}</p>
    <div className="flex flex-wrap gap-3"><button type="button" className="btn btn-sm" disabled={busy} onClick={go} autoFocus>{busy ? 'Please wait…' : yes}</button><button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setAsked(false)}>{no}</button></div>
    {err && <p role="alert" className="msg bad">{err}</p>}</div>);
}
