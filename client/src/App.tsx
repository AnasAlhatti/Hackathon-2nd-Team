import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { AppLayout } from './components/layout/AppLayout.tsx'
import { RequireRole } from './components/layout/Guards.tsx'
import { ScrollReveal } from './components/ScrollReveal.tsx'
import { PublicLayout } from './components/layout/PublicLayout.tsx'
import { PageLoader } from './components/ui/States.tsx'
import { env } from './config/env.ts'

// Public
const HomePage = lazy(() => import('./features/public/HomePage.tsx'))
const HowItWorksPage = lazy(() => import('./features/public/HowItWorksPage.tsx'))
const ForOrganizationsPage = lazy(() => import('./features/public/ForOrganizationsPage.tsx'))
const AboutPage = lazy(() => import('./features/public/AboutPage.tsx'))
const LegalPage = lazy(() => import('./features/public/LegalPage.tsx'))
const NotFoundPage = lazy(() => import('./features/public/NotFoundPage.tsx'))
// Auth
const LoginPage = lazy(() => import('./features/auth/LoginPage.tsx'))
const RegisterPage = lazy(() => import('./features/auth/RegisterPage.tsx'))
const RegisterVolunteerPage = lazy(() => import('./features/auth/RegisterVolunteerPage.tsx'))
const RegisterOrganizationPage = lazy(() => import('./features/auth/RegisterOrganizationPage.tsx'))
// Volunteer
const ExplorePage = lazy(() => import('./features/volunteer/ExplorePage.tsx'))
const TaskDetailPage = lazy(() => import('./features/volunteer/TaskDetailPage.tsx'))
const VolunteerOverview = lazy(() => import('./features/volunteer/VolunteerOverview.tsx'))
const MyApplicationsPage = lazy(() => import('./features/volunteer/MyApplicationsPage.tsx'))
const QrPage = lazy(() => import('./features/volunteer/QrPage.tsx'))
const ImpactPage = lazy(() => import('./features/volunteer/ImpactPage.tsx'))
const VolunteerProfilePage = lazy(() => import('./features/volunteer/ProfilePage.tsx'))
// Organization
const OrgStatusPage = lazy(() => import('./features/organization/OrgStatusPage.tsx'))
const OrgOverview = lazy(() => import('./features/organization/OrgOverview.tsx'))
const OrgTasksPage = lazy(() => import('./features/organization/OrgTasksPage.tsx'))
const TaskFormPage = lazy(() => import('./features/organization/TaskFormPage.tsx'))
const OrgTaskPage = lazy(() => import('./features/organization/OrgTaskPage.tsx'))
const ScanPage = lazy(() => import('./features/organization/ScanPage.tsx'))
const InsightsPage = lazy(() => import('./features/organization/InsightsPage.tsx'))
const OrgProfilePage = lazy(() => import('./features/organization/OrgProfilePage.tsx'))
// Admin
const AdminOverview = lazy(() => import('./features/admin/AdminOverview.tsx'))
const AdminOrganizationsPage = lazy(() => import('./features/admin/AdminOrganizationsPage.tsx'))
const AdminTasksPage = lazy(() => import('./features/admin/AdminTasksPage.tsx'))
// Shared
const NotificationsPage = lazy(() => import('./components/shared/NotificationsPage.tsx'))
const DemoPanel = lazy(() => import('./components/DemoPanel.tsx'))

function ScrollToTop() {
  const { pathname } = useLocation()
  // Block body on purpose: newer browsers return a Promise from scrollTo, which React would treat as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function App() {
  return (
    <>
      <ScrollToTop />
      <ScrollReveal />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="explore" element={<ExplorePage />} />
            <Route path="tasks/:id" element={<TaskDetailPage />} />
            <Route path="how-it-works" element={<HowItWorksPage />} />
            <Route path="for-organizations" element={<ForOrganizationsPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="privacy" element={<LegalPage kind="privacy" />} />
            <Route path="terms" element={<LegalPage kind="terms" />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="register/volunteer" element={<RegisterVolunteerPage />} />
            <Route path="register/organization" element={<RegisterOrganizationPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route
            path="volunteer"
            element={
              <RequireRole role="VOLUNTEER">
                <AppLayout />
              </RequireRole>
            }
          >
            <Route index element={<VolunteerOverview />} />
            <Route path="applications" element={<MyApplicationsPage />} />
            <Route path="applications/:id/qr" element={<QrPage />} />
            <Route path="impact" element={<ImpactPage />} />
            <Route path="profile" element={<VolunteerProfilePage />} />
            <Route path="notifications" element={<NotificationsPage />} />
          </Route>

          <Route
            path="org"
            element={
              <RequireRole role="ORGANIZATION">
                <AppLayout />
              </RequireRole>
            }
          >
            <Route path="status" element={<OrgStatusPage />} />
            <Route path="profile" element={<OrgProfilePage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route
              index
              element={
                <RequireRole role="ORGANIZATION" approved>
                  <OrgOverview />
                </RequireRole>
              }
            />
            <Route
              path="tasks"
              element={
                <RequireRole role="ORGANIZATION" approved>
                  <OrgTasksPage />
                </RequireRole>
              }
            />
            <Route
              path="tasks/new"
              element={
                <RequireRole role="ORGANIZATION" approved>
                  <TaskFormPage />
                </RequireRole>
              }
            />
            <Route
              path="tasks/:id"
              element={
                <RequireRole role="ORGANIZATION" approved>
                  <OrgTaskPage />
                </RequireRole>
              }
            />
            <Route
              path="tasks/:id/edit"
              element={
                <RequireRole role="ORGANIZATION" approved>
                  <TaskFormPage />
                </RequireRole>
              }
            />
            <Route
              path="tasks/:id/scan"
              element={
                <RequireRole role="ORGANIZATION" approved>
                  <ScanPage />
                </RequireRole>
              }
            />
            <Route
              path="insights"
              element={
                <RequireRole role="ORGANIZATION" approved>
                  <InsightsPage />
                </RequireRole>
              }
            />
          </Route>

          <Route
            path="admin"
            element={
              <RequireRole role="ADMIN">
                <AppLayout />
              </RequireRole>
            }
          >
            <Route index element={<AdminOverview />} />
            <Route path="organizations" element={<AdminOrganizationsPage />} />
            <Route path="tasks" element={<AdminTasksPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
          </Route>
        </Routes>
      </Suspense>
      {env.useMocks && (
        <Suspense fallback={null}>
          <DemoPanel />
        </Suspense>
      )}
    </>
  )
}

export default App
