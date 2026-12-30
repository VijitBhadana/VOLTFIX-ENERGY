import './energy-chart.css';

// Demo energy data: replace with inverter or meter readings when available. A plain bar chart in HTML and CSS,
// so it is there with the page: a chart library for six bars was 100 KB of JavaScript to load first.
const DATA = [['Apr', 'April', 410], ['May', 'May', 455], ['Jun', 'June', 430], ['Jul', 'July', 360], ['Aug', 'August', 375], ['Sep', 'September', 420]];
const TOP = 500;
const TICKS = [0, 100, 200, 300, 400, 500];
const peak = Math.max(...DATA.map(([, , kwh]) => kwh));

export default function EnergyChart() {
  return (<figure aria-label="Sample solar output by month, April to September, in kilowatt-hours">
    <div className="bars">
      <div className="bars-grid" aria-hidden="true">{TICKS.map((t) => <span key={t} style={{ bottom: `${(t / TOP) * 100}%` }}><i>{t}</i></span>)}</div>
      <ol className="bars-cols">{DATA.map(([short, month, kwh]) => (
        <li key={short} style={{ '--v': `${(kwh / TOP) * 100}%` }}>
          {/* the whole column answers to the pointer, a finger and the Tab key, not only the bar in it */}
          <span className="bars-hit" role="img" tabIndex={0} aria-label={`${month}: ${kwh} kilowatt-hours`}>
            <span className="bars-bar" />
            {kwh === peak && <span className="bars-peak">{kwh}</span>}
            <span className="bars-tip"><b>{kwh} kWh</b>{month}</span>
            <span className="bars-month">{short}</span>
          </span>
        </li>
      ))}</ol>
    </div>
    <details className="bars-table">
      <summary>Show as a table</summary>
      <table className="data"><thead><tr><th scope="col">Month</th><th scope="col">Output (kWh)</th></tr></thead>
        <tbody>{DATA.map(([, month, kwh]) => <tr key={month}><td>{month}</td><td className="tabular-nums">{kwh}</td></tr>)}</tbody></table>
    </details>
  </figure>);
}
