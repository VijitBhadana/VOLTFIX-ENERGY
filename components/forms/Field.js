'use client';
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

// Label + control + hint + inline error, wired together for screen readers.
export function F({ l, n, id = n, error, hint, children, ...p }) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  const ctl = children ? children : <input id={id} name={n} required aria-invalid={!!error} aria-describedby={describedBy} {...p}/>;
  return (<div className="field"><label htmlFor={id}>{l}</label>{ctl}{hint && <span id={`${id}-hint`} className="hint">{hint}</span>}{error && <span id={`${id}-err`} className="field-err" role="alert">{error}</span>}</div>);
}

/** Props for a select / textarea that F wraps. */
export const sel = (id, err, props) => ({ id, name: id, 'aria-invalid': !!err, 'aria-describedby': err ? `${id}-err` : undefined, ...props });

/** Password input with a show / hide button. */
export function PasswordField({ l, n, id = n, error, hint, autoComplete, ...p }) {
  const [show, setShow] = useState(false);
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  return (<div className="field"><label htmlFor={id}>{l}</label>
    <div className="pw-wrap">
      <input id={id} name={n} type={show ? 'text' : 'password'} required autoComplete={autoComplete} maxLength={128} spellCheck={false} autoCapitalize="none" aria-invalid={!!error} aria-describedby={describedBy} {...p}/>
      <button type="button" className="pw-toggle" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>{show ? <EyeOff size={18} aria-hidden="true"/> : <Eye size={18} aria-hidden="true"/>}</button>
    </div>
    {hint && <span id={`${id}-hint`} className="hint">{hint}</span>}{error && <span id={`${id}-err`} className="field-err" role="alert">{error}</span>}</div>);
}

/** Six-digit one-time code: numeric keypad on phones, and the code from an SMS/email suggestion bar fills it. */
export function CodeField({ error, ...p }) {
  return <F l="6-digit code" n="code" error={error} inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} placeholder="••••••" className="code-input" {...p}/>;
}
