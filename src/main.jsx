import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import Login from './Login.jsx'
import Dashboard from './Dashboard.jsx'
import './styles.css'

function App() {
  const [token, setToken] = useState(sessionStorage.getItem('token'))
  const signIn = (t) => { sessionStorage.setItem('token', t); setToken(t) }
  const signOut = () => { sessionStorage.clear(); setToken(null) }
  return token ? <Dashboard onSignOut={signOut} /> : <Login onSignIn={signIn} />
}

createRoot(document.getElementById('root')).render(<App />)
