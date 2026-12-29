import CompanyGrid from '@/components/site/CompanyGrid';

export const metadata = {
  title: 'Compare solar installers',
  description: 'Compare solar installers side by side on price per kW, warranty, panel efficiency and PM Surya Ghar subsidy eligibility.',
  alternates: { canonical: '/compare' },
};
export default function Compare() {
  return (<main id="main" tabIndex={-1}><section className="page-top"><div className="wrap"><div className="eyebrow">Compare</div><h1 className="title">Solar installers side by side</h1><p className="lead mb-10">Sort by price, rating or warranty. Tick up to three to compare in detail. Sample data shown; prices are indicative.</p><CompanyGrid compare/></div></section></main>);
}
