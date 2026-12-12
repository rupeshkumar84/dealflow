import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import Login from './pages/Login'
import Profile from './pages/Profile'
import Listings from './pages/Listings'
import Dashboard from './pages/Dashboard'
import Meetings from './pages/Meetings'
import MeetRoom from './pages/MeetRoom'
import VoiceAssistant from './components/VoiceAssistant'
import ThemeToggle from './components/ThemeToggle'

const loggedIn = () => !!localStorage.getItem('token')

function Protected({ children }) {
  return loggedIn() ? children : <Navigate to="/login" replace />
}

function Layout({ children }) {
  const nav = useNavigate()
  const logout = () => { localStorage.removeItem('token'); nav('/login') }
  return (
    <>
      <header className="nav">
        <b className="brand">DealFlow</b>
        <NavLink to="/">Matches</NavLink>
        <NavLink to="/listings">My Needs &amp; Offers</NavLink>
        <NavLink to="/meetings">📹 Meetings</NavLink>
        <NavLink to="/profile">Profile</NavLink>
        <span className="spacer" />
        <ThemeToggle />
        <button className="link" onClick={logout}>Logout</button>
      </header>
      <main className="page">{children}</main>
      <VoiceAssistant />
      <footer className="privacy">
        Privacy: we store only business info you enter. Passwords are hashed. Matched businesses see your
        business name, city, category, website and contact email — never your login details.
      </footer>
    </>
  )
}

export default function App() {
  const wrap = el => <Protected><Layout>{el}</Layout></Protected>
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={wrap(<Dashboard />)} />
      <Route path="/listings" element={wrap(<Listings />)} />
      <Route path="/profile" element={wrap(<Profile />)} />
      <Route path="/meetings" element={wrap(<Meetings />)} />
      <Route path="/meet/:roomId" element={<MeetRoom />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
