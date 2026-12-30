// Placeholders in the shape of what is loading (.sk in globals.css). Put the blocks of one loading area inside
// <Loading>: it tells screen readers once that something is on its way, and hides the blocks from them.

/** One grey block. Give it its size with classes: <Sk className="h-4 w-40" />. */
export const Sk = ({ className = '', style }) => <span className={`sk ${className}`} style={style} />;

export function Loading({ label = 'Loading…', className = '', children }) {
  return (
    <div role="status" className={`sk-in ${className}`}>
      <span className="sr-only-x">{label}</span>
      <div aria-hidden="true" className="contents">{children}</div>
    </div>
  );
}

/** Lines of text: one block for each width, e.g. widths={['w-full', 'w-2/3']}. */
export const SkText = ({ widths, className = 'h-3.5', gap = 'gap-2.5' }) => <span className={`flex flex-col ${gap}`}>{widths.map((w, i) => <Sk key={i} className={`${className} ${w}`} />)}</span>;

/** A label with its input under it, as tall as .field. */
export const SkField = ({ label = 'w-24' }) => <div className="mb-[18px]"><Sk className={`mb-2 h-[15px] ${label}`} /><Sk className="h-[51px] w-full" /></div>;
