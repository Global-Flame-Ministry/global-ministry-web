import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AppToaster } from './components/ui/Toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/guards/ProtectedRoute';
import AdminRoute from './components/guards/AdminRoute';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import TopProgressBar from './components/TopProgressBar';
import Home              from './pages/Home';
import ErrorBoundary from './components/ErrorBoundary';
import MainAdminOnly from './components/guards/MainAdminOnly';

// CQ-001: every page except Home is its own chunk, loaded when first visited.

// Public pages (Home is eager: it is the landing page)
const BookStore = lazy(() => import('./pages/BookStore'));
const Sermons = lazy(() => import('./pages/Sermons'));
const SermonDetail = lazy(() => import('./pages/SermonDetail'));
const SeriesDetail = lazy(() => import('./pages/SeriesDetail'));
const Clips = lazy(() => import('./pages/Clips'));
const ClipDetail = lazy(() => import('./pages/ClipDetail'));
const Events = lazy(() => import('./pages/Events'));
const EventDetails = lazy(() => import('./pages/EventDetails'));
const Ministries = lazy(() => import('./pages/Ministries'));
const Give = lazy(() => import('./pages/Give'));
const Announcements = lazy(() => import('./pages/AnnouncementsPage'));
const Contact = lazy(() => import('./pages/Contact'));
const PrayerRequestPage = lazy(() => import('./pages/PrayerRequestPage'));
const MinistryDetail = lazy(() => import('./pages/MinistryDetail'));
const CounsellingPage = lazy(() => import('./pages/CounsellingPage'));
const PlanYourVisit = lazy(() => import('./pages/PlanYourVisit'));
const About = lazy(() => import('./pages/About'));
const OurStory = lazy(() => import('./pages/OurStory'));
const OurMission = lazy(() => import('./pages/OurMission'));
const SeniorPastor = lazy(() => import('./pages/SeniorPastor'));
const CoPastor = lazy(() => import('./pages/CoPastor'));
const CoreBeliefs = lazy(() => import('./pages/CoreBeliefs'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const BlogPostDetail = lazy(() => import('./pages/BlogPostDetail'));

// Dev-only style sample (tokens and components). import.meta.env.DEV is false in production builds,
// so Vite drops this import and the page never ships, is never prerendered and is never linked.
const DesignSystem = import.meta.env.DEV ? lazy(() => import('./pages/DesignSystem')) : null;

// Sign-in and account pages
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const ConfirmEmailChange = lazy(() => import('./pages/auth/ConfirmEmailChange'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));
const ResendConfirmPage = lazy(() => import('./pages/auth/ResendConfirmPage'));
const ConfirmEmailPage = lazy(() => import('./pages/auth/ConfirmEmailPage'));
const EmailPreferences = lazy(() => import('./pages/EmailPreferences'));
const NewsletterConfirm = lazy(() => import('./pages/newsletter/NewsletterConfirm'));
const NewsletterUnsubscribe = lazy(() => import('./pages/newsletter/NewsletterUnsubscribe'));
const NewsletterPreferences = lazy(() => import('./pages/newsletter/NewsletterPreferences'));

// Member dashboard
const UserDashboard = lazy(() => import('./pages/UserDashboard'));

// Admin (only admins download this code)
const AdminLayout = lazy(() => import('./components/AdminLayout'));
const Admin = lazy(() => import('./pages/Admin/Admin'));
const AdminContacts = lazy(() => import('./pages/Admin/AdminContacts'));
const AdminAnnouncements = lazy(() => import('./pages/Admin/AdminAnnouncements'));
const AdminHeroSlides = lazy(() => import('./pages/Admin/AdminHeroSlides'));
const AdminClipWriteUp = lazy(() => import('./pages/Admin/AdminClipWriteUp'));
const AdminEvents = lazy(() => import('./pages/Admin/AdminEvents'));
const AdminSermons = lazy(() => import('./pages/Admin/AdminSermons'));
const AdminPrayerRequests = lazy(() => import('./pages/Admin/AdminPrayerRequests'));
const AdminTestimonies = lazy(() => import('./pages/Admin/AdminTestimonies'));
const AdminUsers = lazy(() => import('./pages/Admin/AdminUsers'));
const AdminNewsletter = lazy(() => import('./pages/Admin/AdminNewsletter'));
const AdminBooks = lazy(() => import('./pages/Admin/AdminBooks'));
const AdminDonations = lazy(() => import('./pages/Admin/AdminDonations'));
const AdminTrash = lazy(() => import('./pages/Admin/AdminTrash'));
const AdminBulkEmail = lazy(() => import('./pages/Admin/AdminBulkEmail'));
const AdminMinistries = lazy(() => import('./pages/Admin/AdminMinistries'));
const AdminCounselling = lazy(() => import('./pages/Admin/AdminCounselling'));
const AdminBlog = lazy(() => import('./pages/Admin/AdminBlog'));

// Youth community
const YouthLayout = lazy(() => import('./components/Youth/YouthLayout'));
const YouthHomePage = lazy(() => import('./pages/Youth/YouthHomePage'));
const YouthAboutPage = lazy(() => import('./pages/Youth/YouthAboutPage'));
const YouthServicesPage = lazy(() => import('./pages/Youth/YouthServicesPage'));
const YouthActivitiesPage = lazy(() => import('./pages/Youth/YouthActivitiesPage'));
const YouthTeamPage = lazy(() => import('./pages/Youth/YouthTeamPage'));
const YouthBlogPage = lazy(() => import('./pages/Youth/YouthBlogPage'));
const YouthReviewPage = lazy(() => import('./pages/Youth/YouthReviewPage'));
const YouthContactPage = lazy(() => import('./pages/Youth/YouthContactPage'));
const YouthEventsPage = lazy(() => import('./pages/Youth/YouthEventsPage'));
const YouthAnnouncementsPage = lazy(() => import('./pages/Youth/YouthAnnouncementsPage'));
const JoinYouthPage = lazy(() => import('./pages/Youth/JoinYouthPage'));

//  SCROLL TO TOP 
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

// LAYOUTS 
const PublicLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <Navbar />
    <main id="main" tabIndex={-1} className="flex min-h-screen flex-col bg-canvas outline-none">
      {children}
    </main>
    <Footer />
  </>
);

// CQ-004: an error in one page shows a message instead of blanking the site; navigating away clears it.
const RouteErrorBoundary = ({ children }: { children: React.ReactNode }) => {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
};

// Shown for the moment a page's code is loading; keeps the page height so nothing jumps.
const RouteFallback = () => <div className="min-h-screen" aria-busy="true" />;

// APP 
const App: React.FC = () => {
  return (
    <Router>
      <AuthProvider>
        <ScrollToTop />
        <TopProgressBar />

        <AppToaster />

        <div className="flex flex-col min-h-screen">
          {/* CQ-001: pages load on demand, so admin, dashboard and auth code no longer ship to every visitor. */}
          <RouteErrorBoundary>
          <Suspense fallback={<RouteFallback />}>
          <Routes>

            {/* ── YOUTH COMMUNITY ROUTES ────────────────────────────────── */}
          <Route path="/youth" element={<YouthLayout />}>
            <Route index element={<YouthHomePage />} />
            <Route path="about"         element={<YouthAboutPage />} />
            <Route path="services"      element={<YouthServicesPage />} />
            <Route path="activities"    element={<YouthActivitiesPage />} />
            <Route path="team"          element={<YouthTeamPage />} />
            <Route path="blog"          element={<YouthBlogPage />} />
            <Route path="reviews"       element={<YouthReviewPage />} />
            <Route path="contact"       element={<YouthContactPage />} />
            <Route path="events"        element={<YouthEventsPage />} />
            <Route path="announcements" element={<YouthAnnouncementsPage />} />

            {/* Join Youth — only for logged-in Ministry members */}
            <Route element={<ProtectedRoute />}>
              <Route path="join" element={<JoinYouthPage />} />
            </Route>
          </Route>

            {/* PUBLIC ROUTES */}
            <Route path="/"
              element={<PublicLayout><Home /></PublicLayout>} />

            <Route path="/about"
              element={<PublicLayout><About /></PublicLayout>} />
            <Route path="/our-story"
              element={<PublicLayout><OurStory /></PublicLayout>} />
            <Route path="/our-mission"
              element={<PublicLayout><OurMission /></PublicLayout>} />
            <Route path="/senior-pastor"
              element={<PublicLayout><SeniorPastor /></PublicLayout>} />
            <Route path="/co-pastor"
              element={<PublicLayout><CoPastor /></PublicLayout>} />
            <Route path="/core-beliefs"
              element={<PublicLayout><CoreBeliefs /></PublicLayout>} />

              <Route path="/plan-your-visit" element={<PublicLayout><PlanYourVisit /></PublicLayout>} />

            <Route path="/prayer-request"
              element={<PublicLayout><PrayerRequestPage /></PublicLayout>} />
            <Route path="/books"
              element={<PublicLayout><BookStore /></PublicLayout>} />
            <Route path="/sermons"
              element={<PublicLayout><Sermons /></PublicLayout>} />
            <Route path="/sermons/series/:seriesSlug"
              element={<PublicLayout><SeriesDetail /></PublicLayout>} />
            <Route path="/sermons/:slug"
              element={<PublicLayout><SermonDetail /></PublicLayout>} />
            <Route path="/clips"
              element={<PublicLayout><Clips /></PublicLayout>} />
            <Route path="/clips/:slug"
              element={<PublicLayout><ClipDetail /></PublicLayout>} />
            <Route path="/events"
              element={<PublicLayout><Events /></PublicLayout>} />
            <Route path="/events/:slug"
              element={<PublicLayout><EventDetails /></PublicLayout>} />
            <Route path="/ministries"
              element={<PublicLayout><Ministries /></PublicLayout>} />
            <Route path="/ministries/:slug"
              element={<PublicLayout><MinistryDetail /></PublicLayout>} />
            <Route path="/give"
              element={<PublicLayout><Give /></PublicLayout>} />
            <Route path="/blog"
              element={<PublicLayout><BlogPage /></PublicLayout>} />
            <Route path="/blog/:slug"
              element={<PublicLayout><BlogPostDetail /></PublicLayout>} />
            <Route path="/contact"
              element={<PublicLayout><Contact /></PublicLayout>} />
            <Route path="/announcements"
              element={<PublicLayout><Announcements /></PublicLayout>} />
              <Route path="/confirm-email-change"
              element={<ConfirmEmailChange />}
            />
            <Route path="/counselling"
              element={<PublicLayout><CounsellingPage /></PublicLayout>} />

            {/* AUTH ROUTES */}
            <Route path="/login"
              element={<LoginPage />} />
            <Route path="/register"
              element={<RegisterPage />} />
            <Route path="/forgot-password"
              element={<ForgotPasswordPage />} />
            <Route path="/reset-password"
              element={<ResetPasswordPage />} />
            <Route path="/confirm-email"
              element={<ConfirmEmailPage />} />
            <Route path="/resend-confirmation"
              element={<ResendConfirmPage />} />
            <Route path="/email-preferences"
              element={<EmailPreferences />} />
            {/* Newsletter links from emails: app-only, noindex (AuthShell), not in the sitemap. */}
            <Route path="/newsletter/confirm" element={<NewsletterConfirm />} />
            <Route path="/newsletter/unsubscribe" element={<NewsletterUnsubscribe />} />
            <Route path="/newsletter/preferences" element={<NewsletterPreferences />} />

            {/* PROTECTED ROUTES */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard"
                element={<PublicLayout><UserDashboard /></PublicLayout>} />
            </Route>


            {/* ADMIN ROUTES */}
            <Route path="/admin" element={<AdminRoute />}>
              <Route index element={<AdminLayout><Admin /></AdminLayout>} />
              <Route path="contacts"
                element={<AdminLayout><AdminContacts /></AdminLayout>} />
              <Route path="announcements"
                element={<AdminLayout><AdminAnnouncements /></AdminLayout>} />
              <Route path="events"
                element={<AdminLayout><AdminEvents /></AdminLayout>} />
              <Route path="sermons"
                element={<AdminLayout><AdminSermons /></AdminLayout>} />
              <Route path="prayer-requests"
                element={<AdminLayout><AdminPrayerRequests /></AdminLayout>} />
              <Route path="testimonies"
                element={<AdminLayout><AdminTestimonies /></AdminLayout>} />
              <Route path="users"
                element={<AdminLayout><MainAdminOnly><AdminUsers /></MainAdminOnly></AdminLayout>} />
              <Route path="newsletter"
                element={<AdminLayout><AdminNewsletter /></AdminLayout>} />
              <Route path="donations"
                element={<AdminLayout><AdminDonations /></AdminLayout>} />
              <Route path="trash"
                element={<AdminLayout><MainAdminOnly><AdminTrash /></MainAdminOnly></AdminLayout>} />
              <Route path="books"
                element={<AdminLayout><AdminBooks /></AdminLayout>} />
              <Route path="bulk-email"
                element={<AdminLayout><AdminBulkEmail /></AdminLayout>} />
              <Route path="ministries"
                element={<AdminLayout><AdminMinistries /></AdminLayout>} />
              <Route path="counselling"
                element={<AdminLayout><AdminCounselling /></AdminLayout>} />
              <Route path="blog"
                element={<AdminLayout><AdminBlog /></AdminLayout>} />
              <Route path="hero-slides"
                element={<AdminLayout><AdminHeroSlides /></AdminLayout>} />
              <Route path="clips/:id/write-up"
                element={<AdminLayout><AdminClipWriteUp /></AdminLayout>} />
            </Route>

            {!!DesignSystem && <Route path="/design-system" element={<DesignSystem />} />}

            {/* 404 */}
            <Route path="*" element={<PublicLayout><NotFoundPage /></PublicLayout>} />

          </Routes>
          </Suspense>
          </RouteErrorBoundary>
        </div>
      </AuthProvider>
    </Router>
  );
};

export default App;