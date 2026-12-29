'use client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

// Demo energy data — replace with inverter/meter readings when available.
const energy = ['Apr','May','Jun','Jul','Aug','Sep'].map((m,i) => ({ m, kwh:[410,455,430,360,375,420][i] }));

export default function EnergyChart() {
  return (<div style={{height:260}} role="img" aria-label="Bar chart of sample monthly solar output, April to September, between 360 and 455 kilowatt-hours"><ResponsiveContainer><BarChart data={energy}><XAxis dataKey="m" stroke="#a5adba"/><YAxis stroke="#a5adba"/><Tooltip contentStyle={{background:'#0d1116',border:'1px solid #333'}}/><Bar dataKey="kwh" fill="#2fa35c" isAnimationActive={false}/></BarChart></ResponsiveContainer></div>);
}
