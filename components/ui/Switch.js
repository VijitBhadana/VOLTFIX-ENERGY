/** An on/off switch with its label and an explanation. */
export default function Switch({ on, onChange, label, note, disabled }) {
  return (<button type="button" role="switch" aria-checked={on} disabled={disabled} className="switch" onClick={() => onChange(!on)}>
    <span className="switch-track" aria-hidden="true"><i /></span><span className="min-w-0"><b>{label}</b>{note && <small>{note}</small>}</span>
  </button>);
}
