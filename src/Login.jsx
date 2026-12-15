import { useState } from 'react'
import { login } from './api.js'

export default function Login({ onSignIn }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.target)
    setBusy(true); setError('')
    try {
      const token = await login(form.get('email'), form.get('password'))
      if (!token) throw new Error('No token in the response')
      onSignIn(token)
    } catch (err) {
      setError(`Could not sign in. ${err.message}`)
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>Crowd Management</h1>
        <label>Email<input name="email" type="email" required /></label>
        <label>Password<input name="password" type="password" required /></label>
        {error && <p role="alert" className="error">{error}</p>}
        <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  )
}
