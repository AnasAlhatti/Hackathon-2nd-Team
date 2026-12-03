import { NavLink, Route, Routes } from 'react-router'
import ApiStatus from './components/ApiStatus.tsx'
import AdminPage from './features/admin/AdminPage.tsx'
import LoginPage from './features/auth/LoginPage.tsx'
import OrganizationPage from './features/organization/OrganizationPage.tsx'
import VolunteerPage from './features/volunteer/VolunteerPage.tsx'

const links = [
  { to: '/', label: 'Home' },
  { to: '/login', label: 'Sign in' },
  { to: '/volunteer', label: 'Volunteer' },
  { to: '/organization', label: 'Organization' },
  { to: '/admin', label: 'Admin' },
]

function App() {
  return (
    <div className="mx-auto max-w-3xl p-4">
      <nav className="flex flex-wrap gap-4 border-b pb-3">
        {links.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              isActive ? 'font-semibold underline' : 'text-gray-600'
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <main className="py-6">
        <Routes>
          <Route
            path="/"
            element={
              <>
                <h1 className="text-2xl font-bold">Livo</h1>
                <ApiStatus />
              </>
            }
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/volunteer" element={<VolunteerPage />} />
          <Route path="/organization" element={<OrganizationPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
