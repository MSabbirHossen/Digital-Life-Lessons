import { lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { RequireAccess } from "./components/RequireAccess";
import { ConfirmProvider } from "./components/ui/Confirm";
import { AuthProvider } from "./context/AuthContext";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { SiteLayout } from "./layouts/SiteLayout";
import Home from "./pages/Home";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const PublicLessons = lazy(() => import("./pages/PublicLessons"));
const LessonDetails = lazy(() => import("./pages/LessonDetailsPage"));
const AuthorProfile = lazy(() => import("./pages/AuthorProfilePage"));
const Pricing = lazy(() => import("./pages/PricingPage"));
const MeetDeveloper = lazy(() => import("./pages/MeetDeveloper"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccessPage"));
const PaymentCancel = lazy(() => import("./pages/PaymentCancelPage"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const LessonEditor = lazy(() => import("./pages/LessonEditor"));
const MyLessons = lazy(() => import("./pages/MyLessonsPage"));
const MyFavorites = lazy(() => import("./pages/MyFavoritesPage"));
const UserProfile = lazy(() => import("./pages/UserProfilePage"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboardPage"));
const ManageUsers = lazy(() => import("./pages/ManageUsersPage"));
const ManageLessons = lazy(() => import("./pages/ManageLessonsPage"));
const ReportedLessons = lazy(() => import("./pages/ReportedLessonsPage"));

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <ConfirmProvider>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/lessons" element={<PublicLessons />} />
            <Route path="/lessons/:id" element={<LessonDetails />} />
            <Route path="/profile/:userId" element={<AuthorProfile />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/meet-the-developer" element={<MeetDeveloper />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />

            {/* Addresses used by earlier versions of the site */}
            <Route path="/lesson/:id" element={<LessonDetails />} />
            <Route
              path="/public-lessons"
              element={<Navigate to="/lessons" replace />}
            />
            <Route
              path="/dashboard/admin/profile"
              element={<Navigate to="/dashboard/profile" replace />}
            />

            <Route element={<RequireAccess />}>
              <Route path="/payment/success" element={<PaymentSuccess />} />
              <Route path="/payment/cancel" element={<PaymentCancel />} />
              <Route path="/dashboard/add-lesson" element={<LessonEditor />} />
              <Route
                path="/dashboard/update-lesson/:id"
                element={<LessonEditor />}
              />
              <Route path="/dashboard" element={<DashboardLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="my-lessons" element={<MyLessons />} />
                <Route path="my-favorites" element={<MyFavorites />} />
                <Route path="profile" element={<UserProfile />} />
                <Route path="admin" element={<RequireAccess level="staff" />}>
                  <Route path="reported-lessons" element={<ReportedLessons />} />
                  <Route path="manage-lessons" element={<ManageLessons />} />
                  <Route element={<RequireAccess level="admin" />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="manage-users" element={<ManageUsers />} />
                  </Route>
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        <ToastContainer position="bottom-right" autoClose={4000} />
      </ConfirmProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
