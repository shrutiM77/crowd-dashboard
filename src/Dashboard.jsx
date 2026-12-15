import { useEffect, useState } from 'react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend } from 'recharts'
import { getSites, startSim, analytics, subscribe } from './api.js'
import { findRows, findNumber, toChart, isTime } from './parse.js'

const COLORS = ['#0b6e8a', '#c2571a', '#5b4bb7']

function Chart({ title, rows }) {
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => k !== 'label')
  return (
    <section className="box">
      <h2>{title}</h2>
      {!keys.length ? <p>No data for this date.</p> : (
        <ResponsiveContainer width="100%" height={230}>
          <LineChart data={rows}>
            <XAxis dataKey="label" /><YAxis width={36} /><Tooltip /><Legend />
            {keys.map((k, i) => <Line key={k} dataKey={k} stroke={COLORS[i % 3]} dot={false} />)}
          </LineChart>
        </ResponsiveContainer>
      )}
    </section>
  )
}

export default function Dashboard({ onSignOut }) {
  const [sites, setSites] = useState([])
  const [siteId, setSiteId] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [page, setPage] = useState(1)
  const [data, setData] = useState({})
  const [events, setEvents] = useState([])
  const [status, setStatus] = useState('Connecting…')
  const [error, setError] = useState('')

  useEffect(() => {
    getSites().then((list) => { setSites(list); setSiteId(list[0]?.siteId || '') }).catch((e) => setError(e.message))
    return subscribe((name, payload) => name === 'alert' && setEvents((list) =>
      [{ name, payload, at: new Date().toLocaleTimeString(), id: crypto.randomUUID() }, ...list].slice(0, 20)), setStatus)
  }, [])

  useEffect(() => {
    if (!siteId) return
    let active = true
    const fromUtc = Date.parse(`${date}T00:00:00Z`)
    const body = { siteId, fromUtc, toUtc: fromUtc + 86399999 }
    setError('')
    const cacheKey = `cache:${siteId}:${date}:${page}`
    let cached = {}
    try { cached = JSON.parse(localStorage.getItem(cacheKey)) || {} } catch {}
    setData(cached)
    let timer
    async function load() {
      await Promise.allSettled(['footfall', 'dwell', 'occupancy', 'demographics', 'entry-exit'].map((name) =>
        analytics(name, name === 'entry-exit' ? { ...body, pageNumber: page, pageSize: 10 } : body)
          .then((value) => {
            if (!active) return
            cached[name] = value
            try { localStorage.setItem(cacheKey, JSON.stringify(cached)) } catch {}
            setData((old) => ({ ...old, [name]: value }))
          })
          .catch((e) => { if (active) setError(`${name}: ${e.message}`) })))
      if (active) timer = setTimeout(load, 60000)
    }
    load()
    return () => { active = false; clearTimeout(timer) }
  }, [siteId, date, page])

  const zone = sites.find((s) => s.siteId === siteId)?.timezone
  const records = findRows(data['entry-exit'])
  const show = (key, v) => v == null ? '—' : isTime(key) && v > 1e11 ? new Date(v).toLocaleString([], { timeZone: zone }) : typeof v === 'object' ? JSON.stringify(v) : String(v)

  return (
    <div className="page">
      <header>
        <h1>Crowd Management</h1>
        <select aria-label="Site" value={siteId} onChange={(e) => { setSiteId(e.target.value); setPage(1) }}>
          {sites.map((s) => <option key={s.siteId} value={s.siteId}>{s.name}</option>)}
        </select>
        <input aria-label="Date (UTC)" type="date" value={date} onChange={(e) => { if (e.target.value) { setDate(e.target.value); setPage(1) } }} />
        <button onClick={() => startSim().catch((e) => setError(e.message))}>Start simulation</button>
        <button onClick={onSignOut}>Sign out</button>
      </header>
      {error && <p role="alert" className="error">{error}</p>}
      <section className="metrics">
        <div className="box"><p>Footfall</p><strong>{data.footfall === undefined ? 'Loading…' : findNumber(data.footfall, /footfall|count|total/i) ?? '—'}</strong></div>
        <div className="box"><p>Average dwell (min)</p><strong>{data.dwell === undefined ? 'Loading…' : findNumber(data.dwell, /dwell|avg|average|minutes/i) ?? '—'}</strong></div>
      </section>
      <div className="grid">
        <div>
          <Chart title="Occupancy by hour" rows={toChart(data.occupancy, zone)} />
          <Chart title="Demographics by hour" rows={toChart(data.demographics, zone)} />
        </div>
        <aside className="box">
          <h2>Live alerts</h2>
          <p>{status}</p>
<ul className="alerts">{events.map((e) => { const p = e.payload || {}; return (
            <li key={e.id}>
              <span className={`badge ${p.severity}`}>{p.severity || 'alert'}</span>
              <strong>{p.personName || 'Unknown person'}</strong> · {(p.type || '').replace('-', ' ')}
              <div>{p.zoneName}</div>
              <small>{p.siteName} · {p.ts ? new Date(p.ts).toLocaleTimeString() : e.at}</small>
            </li>) })}</ul>
          {events.length === 0 && <p>No alerts yet.</p>}
        </aside>
      </div>
      <section className="box table">
        <h2>Entry and exit log</h2>
        {!records.length ? <p>No records.</p> : (
          <table>
            <thead><tr>{Object.keys(records[0]).map((k) => <th key={k}>{k}</th>)}</tr></thead>
            <tbody>{records.map((r, i) => <tr key={i}>{Object.keys(records[0]).map((k) => <td key={k}>{show(k, r[k])}</td>)}</tr>)}</tbody>
          </table>
        )}
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button> Page {page}{' '}
        <button disabled={!records.length} onClick={() => setPage(page + 1)}>Next</button>
      </section>
    </div>
  )
}
