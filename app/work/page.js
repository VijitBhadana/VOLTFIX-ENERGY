import WorkClient from './WorkClient';

// Personal page of a professional: requests, jobs and the application. Signed out it explains how to join.
export const metadata = { title: 'My jobs', robots: { index: false, follow: false } };
export default function Work() { return <WorkClient />; }
