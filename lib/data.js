// PLACEHOLDER DATA — replace with real installers/prices (or move to a database table served by the backend).
// The backend validates bookings against its own copy (backend/src/common/catalog.ts): change both together;
// backend/test/unit/catalog-sync.spec.ts fails if services, cities or installer slugs drift apart.
// Services and their categories live in catalog.json (see catalog.js).
export { services } from './catalog';
export const companies = [
  { slug:'sunvolt', name:'SunVolt Power', color:'#ffd60a', pricePerKw:52000, warranty:25, rating:4.7, efficiency:22.1, subsidy:true, tag:'Best value' },
  { slug:'helio-grid', name:'HelioGrid Energy', color:'#22d9ff', pricePerKw:58000, warranty:30, rating:4.8, efficiency:22.8, subsidy:true, tag:'Top rated' },
  { slug:'rooftop-one', name:'RooftopOne Solar', color:'#5cff8f', pricePerKw:49500, warranty:20, rating:4.4, efficiency:21.2, subsidy:true, tag:'Lowest price' },
  { slug:'zenith-pv', name:'Zenith PV', color:'#ff7a45', pricePerKw:64000, warranty:30, rating:4.6, efficiency:23.4, subsidy:false, tag:'Premium panels' },
  { slug:'gridwise', name:'GridWise Installers', color:'#b48cff', pricePerKw:55000, warranty:25, rating:4.5, efficiency:22.0, subsidy:true, tag:'Fast install' },
];
export const cities = ['Bhubaneswar','Cuttack','Delhi NCR','Mumbai','Pune','Bengaluru','Hyderabad','Jaipur','Ahmedabad','Kolkata'];
