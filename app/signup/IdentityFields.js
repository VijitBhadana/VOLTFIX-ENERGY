'use client';
import { useState } from 'react';
import { IdCard, ImageUp } from 'lucide-react';
import { F } from '@/components/forms/Field';
import { aadhaarProblem, dobProblem, grouped, preparePhoto } from '@/lib/aadhaar';

/** What is wrong in these fields, as { field: message }, before anything is sent. */
export function identityProblems(body) {
  const e = {
    aadhaar: aadhaarProblem(body.aadhaar),
    dob: dobProblem(body.dob),
    aadhaarPhoto: body.aadhaarPhoto ? null : 'Add a photo of your Aadhaar card',
    consent: body.consent ? null : 'Tick the box so that we may check your identity',
  };
  return Object.fromEntries(Object.entries(e).filter(([, v]) => v));
}

/**
 * Not `required` natively: the browser would point at one field at a time, this shows every message at once.
 * Professionals only: they go into people's homes, so they prove who they are. `onError(field, message)`
 * sets or clears the message under a field; `photo` / `onPhoto` hold the picture as a data URL.
 */
export default function IdentityFields({ errs, onError, photo, onPhoto }) {
  const [reading, setReading] = useState(false);

  // spaces after every 4 digits, as on the card; left alone while editing in the middle
  const format = (e) => {
    const el = e.target;
    if (el.selectionStart === el.value.length) el.value = grouped(el.value);
    if (errs.aadhaar) onError('aadhaar', null);
  };
  const leave = (e) => { if (e.target.value) { e.target.value = grouped(e.target.value); onError('aadhaar', aadhaarProblem(e.target.value)); } };

  async function pick(e) {
    const el = e.target, file = el.files?.[0];
    if (!file) return;
    setReading(true);
    const r = await preparePhoto(file);
    setReading(false);
    el.value = ''; // the same file can be picked again
    onPhoto(r.photo || null);
    onError('aadhaarPhoto', r.problem || null);
  }

  const err = errs.aadhaarPhoto;
  return (
    <fieldset className="id-check">
      <legend className="sr-only">Identity check</legend>
      <p className="id-check-title"><IdCard size={20} aria-hidden="true"/>Identity check</p>
      <p className="hint mb-5">You will visit customers at home, so we need to know who you are. Your details are stored encrypted and are never shown to customers.</p>
      <F l="Aadhaar number" n="aadhaar" error={errs.aadhaar} inputMode="numeric" autoComplete="off" placeholder="1234 5678 9012" maxLength={19} required={false} aria-required="true" onInput={format} onBlur={leave}/>
      <F l="Date of birth" n="dob" error={errs.dob} type="date" autoComplete="bday" required={false} aria-required="true" hint="As on your Aadhaar card. You must be 18 or older." onChange={() => errs.dob && onError('dob', null)} onBlur={(e) => e.target.value && onError('dob', dobProblem(e.target.value))}/>
      <div className="field">
        <label htmlFor="aadhaarPhoto">Photo of your Aadhaar card (front)</label>
        <div className={`id-photo ${photo ? 'has-photo' : ''} ${err ? 'is-bad' : ''}`}>
          <input id="aadhaarPhoto" type="file" accept="image/*" onChange={pick} aria-invalid={!!err} aria-describedby={`aadhaarPhoto-hint${err ? ' aadhaarPhoto-err' : ''}`}/>
          {photo && <img src={photo} alt="The photo you added of your Aadhaar card"/>}
          <span className="id-photo-label"><ImageUp size={photo ? 17 : 26} aria-hidden="true"/>{reading ? 'Reading the photo…' : photo ? 'Change photo' : 'Take or choose a photo'}</span>
        </div>
        <span id="aadhaarPhoto-hint" className="hint">{photo ? 'Can you read the name and number? If not, take it again.' : 'The whole card, flat, in good light. JPG or PNG.'}</span>
        {err && <span id="aadhaarPhoto-err" className="field-err" role="alert">{err}</span>}
      </div>
      <div className="field !mb-0">
        <label className="id-consent"><input type="checkbox" name="consent" value="yes" aria-invalid={!!errs.consent} aria-describedby={errs.consent ? 'consent-err' : undefined} onChange={() => errs.consent && onError('consent', null)}/><span>I agree that VoltFix stores my Aadhaar details and photo to check my identity.</span></label>
        {errs.consent && <span id="consent-err" className="field-err" role="alert">{errs.consent}</span>}
      </div>
    </fieldset>
  );
}
