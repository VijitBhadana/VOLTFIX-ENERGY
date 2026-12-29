import { SITE_DESC } from '@/lib/site';

export default function manifest() {
  return {
    name: 'VoltFix Energy Solutions', short_name: 'VoltFix',
    description: SITE_DESC,
    start_url: '/', display: 'standalone', background_color: '#060a09', theme_color: '#060a09',
    icons: [{ src: '/icon.png', sizes: '256x256', type: 'image/png' }],
  };
}
