// Response shapes are not confirmed, so these helpers search for the data
export function findRows(data) {
  if (Array.isArray(data)) return data
  for (const value of Object.values(data || {})) {
    const rows = value && typeof value === 'object' ? findRows(value) : []
    if (rows.length) return rows
  }
  return []
}

export function findNumber(data, pattern) {
  for (const [key, value] of Object.entries(data || {})) {
    if (typeof value === 'number' && pattern.test(key)) return Math.round(value * 10) / 10
    if (value && typeof value === 'object') {
      const found = findNumber(value, pattern)
      if (found !== undefined) return found
    }
  }
}

export const isTime = (key) => /utc|time|hour|timestamp/i.test(key)

export function toChart(data, timeZone) {
  return findRows(data).map((row) => {
    const out = {}
    for (const [key, value] of Object.entries(row)) {
      if (isTime(key)) out.label = value > 1e11 ? new Date(value).toLocaleTimeString([], { timeZone, hour: '2-digit', minute: '2-digit' }) : value
      else if (typeof value === 'number') out[key] = value
    }
    return out
  })
}
