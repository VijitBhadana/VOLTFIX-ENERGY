import { Loading, Sk, SkField } from '@/components/ui/Skeleton';

// The booking form is made for the service in the link, so it comes from the server: this stands in from the moment
// a service is pressed.
export default function BookLoading() {
  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap" style={{ maxWidth: 760 }}>
    <Loading label="Loading the booking form…">
      <Sk className="mb-3.5 h-8 w-20 rounded-full" />
      <Sk className="mb-5 mt-3 h-8 w-3/4 max-w-[380px]" />
      <span className="mb-6 flex flex-col gap-3 sm:mb-8"><Sk className="h-4 w-full" /><Sk className="h-4 w-2/3" /></span>
      <span className="mb-6 grid grid-cols-[1fr_1.2fr] gap-3 sm:mb-8 sm:flex"><Sk className="h-11 sm:h-10 sm:w-36" /><Sk className="h-11 sm:h-10 sm:w-44" /></span>
      <div className="card static sm:!p-8">
        <div className="grid gap-x-5 sm:grid-cols-2"><SkField /><SkField label="w-16" /></div>
        <SkField label="w-20" />
        <div className="grid gap-x-5 sm:grid-cols-2"><SkField label="w-28" /><SkField label="w-12" /></div>
        <SkField label="w-10" />
        <SkField label="w-28" />
        <Sk className="mt-6 h-[46px] w-full" />
      </div>
    </Loading>
  </div></section></main>);
}
