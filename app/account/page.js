import { Suspense } from 'react';
import AccountClient from './AccountClient';

// Personal page: keep it out of search results.
export const metadata = { title: 'My account', robots: { index: false, follow: false } };

export default function Account() {
  return <Suspense><AccountClient /></Suspense>;
}
