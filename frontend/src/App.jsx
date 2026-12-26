import { Outlet, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import PublicOnlyRoute from './components/PublicOnlyRoute'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/useAuth'
import BookDetails from './Pages/BookDetails/BookDetails'
import ChangePassword from './Pages/ChangePassword/ChangePassword'
import Favourites from './Pages/Favourites/Favourites'
import ForgotPassword from './Pages/ForgotPassword/ForgotPassword'
import Home from './Pages/Home/Home'
import Login from './Pages/Login/Login'
import MyLibrary from './Pages/MyLibrary/MyLibrary'
import Notes from './Pages/Notes/Notes'
import NotFound from './Pages/NotFound/NotFound'
import OTP from './Pages/OTP/OTP'
import Profile from './Pages/Profile/Profile'
import ResetPassword from './Pages/ResetPassword/ResetPassword'
import Signup from './Pages/Signup/Signup'
import Navbar from './Partials/Navbar/Navbar'
import './App.css'

function AppShell() {
  const { user, logout } = useAuth()

  return (
    <div className="app-layout">
      <Navbar
        user={
          user
            ? {
                name: user.name,
                email: user.email,
              }
            : undefined
        }
        onLogout={logout}
      />
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Guest-Only Authentication Routes (Blocked when logged in with valid token) */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        {/* OTP Route (Supports unauthenticated signup/reset and authenticated change_password) */}
        <Route path="/otp" element={<OTP />} />

        {/* Strictly Authenticated Application Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route path="/" element={<Home />} />
            <Route path="/library" element={<MyLibrary />} />
            <Route path="/my-library" element={<MyLibrary />} />
            <Route path="/library/:bookId" element={<BookDetails />} />
            <Route path="/favourites" element={<Favourites />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/change-password" element={<ChangePassword />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  )
}

export default App
