import { ImageResponse } from 'next/og';

export const alt = 'VoltFix Energy — quality home services, right to your doorstep';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Social share card, generated at build time (no external image needed).
export default function OgImage() {
  return new ImageResponse(
    (<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 80, backgroundColor: '#060a09', backgroundImage: 'radial-gradient(circle at 85% 30%, rgba(31,138,70,0.45), rgba(6,10,9,0) 60%)', color: '#f2f5f3', fontFamily: 'sans-serif' }}>
      <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: 1, marginBottom: 40, display: 'flex' }}>VOLTFIX<span style={{ color: '#2fa35c', marginLeft: 12 }}>ENERGY</span></div>
      <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.08, display: 'flex', flexDirection: 'column' }}>
        <span style={{ display: 'flex' }}>We Bring&nbsp;<span style={{ color: '#2fa35c' }}>Quality Services</span></span>
        <span style={{ display: 'flex' }}>Right to Your&nbsp;<span style={{ color: '#2fa35c' }}>Doorstep</span>.</span>
      </div>
      <div style={{ fontSize: 32, marginTop: 40, color: '#a3ada8', display: 'flex' }}>Cleaning · Plumbing · Electrical · AC · Appliances · Painting · Solar and more</div>
    </div>), size);
}
