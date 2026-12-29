import CalculatorClient from './CalculatorClient';

export const metadata = {
  title: 'Solar calculator & PM Surya Ghar subsidy',
  description: 'Size your rooftop solar system, see your PM Surya Ghar and state subsidy, payback time and EMI in 60 seconds. Estimates only.',
  alternates: { canonical: '/calculator' },
};
export default function Calculator() { return <CalculatorClient />; }
