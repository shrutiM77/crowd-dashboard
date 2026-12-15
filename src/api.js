import { io } from 'socket.io-client'

const BASE = import.meta.env.VITE_API_URL || 'https://hiring-dev.internal.kloudspot.com'

async function request(path, body) {
  const token = sessionStorage.getItem('token')
  const res = await fetch(BASE + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  // the server answers 403 (not 401) when the token has expired
  if (token && (res.status === 401 || /expired token/i.test(data?.message))) { sessionStorage.clear(); location.reload() }
  if (!res.ok) throw new Error(`${path}: ${res.status} ${data?.message || ''}`)
  return data
}

export const login = async (email, password) => (await request('/api/auth/login', { email, password }))?.token
export const getSites = () => request('/api/sites')
export const startSim = () => request('/api/sim/start')
export const analytics = (name, body) => request(`/api/analytics/${name}`, body)

// The event names are not documented yet, so listen to every event
export function subscribe(onEvent, onStatus) {
  const socket = io(BASE, { auth: { token: sessionStorage.getItem('token') } })
  socket.on('connect', () => onStatus('Live'))
  socket.on('disconnect', () => onStatus('Disconnected'))
  socket.on('connect_error', () => onStatus('Live feed unavailable'))
  socket.onAny(onEvent)
  return () => socket.disconnect()
}
