import React, { useEffect, useState } from 'react';
import { useSheet } from '../ui.jsx';
import { Avatar } from '../ui.jsx';
import { WX, wxIcon } from '../ext.js';
import { flag, timeIn, temp, dmy, DAYS, parseISO, first } from '../util.js';

// Full forecast for one family city (opens when a clock tile is tapped)
export default function WeatherSheet({ place }) {
  const { close } = useSheet();
  const [f, setF] = useState(null); const [err, setErr] = useState('');
  useEffect(() => {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}`
      + '&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,relative_humidity_2m'
      + '&hourly=temperature_2m,weather_code,precipitation_probability,is_day'
      + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset'
      + '&timezone=auto&forecast_days=7';
    fetch(u).then(r => r.json()).then(j => { if (!j.current) throw new Error(); setF(j); }).catch(() => setErr('Could not load the forecast — check your connection.'));
  }, [place.key]);

  const c = f && f.current, h = f && f.hourly, d = f && f.daily;
  let hours = [];
  if (h && h.time && c) {
    const start = Math.max(0, h.time.findIndex(t => t >= c.time.slice(0, 13)));
    hours = h.time.slice(start, start + 24).map((t, i) => ({ t: t.slice(11, 16), temp: h.temperature_2m[start + i], code: h.weather_code[start + i], day: h.is_day ? h.is_day[start + i] : 1, rain: h.precipitation_probability ? h.precipitation_probability[start + i] : null }));
  }
  const web = 'https://www.google.com/search?q=' + encodeURIComponent('weather ' + place.city + (place.country ? ' ' + place.country : ''));
  return <div>
    <h2>{flag(place)} {place.city}</h2>
    <div className="muted sm">Local time {timeIn(place.tz)} · {place.members.map(m => first(m.name)).join(', ')}</div>
    <div className="chips" style={{ marginTop: 8 }}>{place.members.map(m => <span key={m.id} className="chip"><Avatar m={m} size={20} />{first(m.name)}</span>)}</div>
    {err && <div className="err">{err}</div>}
    {!f && !err && <div className="center" style={{ minHeight: 160 }}><div className="spin" /></div>}
    {c && <>
      <div className="wxnow"><span className="e">{wxIcon(c.weather_code, c.is_day)}</span><div><div className="big">{temp(c.temperature_2m)}</div><div className="muted sm">{(WX[c.weather_code] || ['', ''])[1]} · feels like {temp(c.apparent_temperature)}</div></div></div>
      <div className="muted sm">💨 Wind {Math.round(c.wind_speed_10m)} km/h · 💧 Humidity {c.relative_humidity_2m}%{d && d.sunrise ? ` · 🌅 ${d.sunrise[0].slice(11, 16)} · 🌇 ${d.sunset[0].slice(11, 16)}` : ''}</div>
      <label className="l">Next 24 hours</label>
      <div className="hours">{hours.map((x, i) => <div key={i}>{i === 0 ? 'Now' : x.t}<span className="e">{wxIcon(x.code, x.day)}</span>{temp(x.temp)}{x.rain ? <div className="sm" style={{ color: '#2A86C6' }}>{x.rain}%</div> : null}</div>)}</div>
      {d && <><label className="l">Next 7 days</label>
        <table className="tbl days7"><tbody>{d.time.map((t, i) => <tr key={t}>
          <td><b>{i === 0 ? 'Today' : DAYS[parseISO(t).getDay()].slice(0, 3)}</b> <span className="muted sm">{dmy(t).slice(0, 5)}</span></td>
          <td>{wxIcon(d.weather_code[i], 1)}</td>
          <td className="sm" style={{ color: '#2A86C6' }}>{d.precipitation_probability_max && d.precipitation_probability_max[i] ? d.precipitation_probability_max[i] + '%' : ''}</td>
          <td style={{ textAlign: 'right' }}><b>{temp(d.temperature_2m_max[i])}</b> <span className="muted">{temp(d.temperature_2m_min[i])}</span></td>
        </tr>)}</tbody></table></>}
    </>}
    <div className="sm muted" style={{ marginTop: 10 }}>Forecast from Open-Meteo.</div>
    <div className="acts"><a className="btn ghost" href={web} target="_blank" rel="noopener">More on the web</a><button className="btn" onClick={close}>Close</button></div>
  </div>;
}
