import { Loading, Sk, SkField } from '@/components/ui/Skeleton';

/** The form inside AuthShell's card while it is on its way. `fields`: a class for the width of each label. */
export default function AuthLoading({ hint = ['w-64'], pick = false, fields }) {
  return (<Loading label="Loading the form…">
    <Sk className="my-1 h-7 w-48 max-w-full" />
    <span className="mb-7 mt-3 flex flex-col gap-2.5">{hint.map((w, i) => <Sk key={i} className={`h-3.5 max-w-full ${w}`} />)}</span>
    {pick && <span className="role-pick"><Sk className="h-[88px] rounded-[10px]" /><Sk className="h-[88px] rounded-[10px]" /></span>}
    {fields.map((w, i) => <SkField key={i} label={w} />)}
    <Sk className="mt-6 h-[46px] w-full" />
  </Loading>);
}
