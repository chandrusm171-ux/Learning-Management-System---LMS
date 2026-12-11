import Community, {CommunityHub} from "@/pages/community/Community";
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Settings from "@/pages/student/Settings";
import Notifications from "@/pages/student/Notifications";
import Certificates, { VerifyCertificate } from "@/pages/student/Certificates";
import { useEffect, lazy, Suspense } from "react";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import MainLayout from "@/layouts/MainLayout";
import DashboardLayout from "@/layouts/DashboardLayout";
import AdminLayout from "@/layouts/AdminLayout";
import Home from "@/pages/Home";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import CourseCatalog from "@/pages/courses/CourseCatalog";
import CourseDetail from "@/pages/courses/CourseDetail";
import { useSocket } from '@/hooks/useSocket';

const StudyStudio=lazy(()=>import("@/pages/ai/StudyStudio"));
const Payments=lazy(()=>import("@/pages/payments/Payments"));
const Audit=lazy(()=>import("@/pages/admin/Audit"));
const AssessmentWorkspace=lazy(()=>import("@/pages/assessments/Workspace"));
const AssessmentHub=lazy(()=>import("@/pages/assessments/Hub"));
const AdminDashboard=lazy(()=>import("@/pages/admin/Dashboard"));
const CourseBuilder=lazy(()=>import("@/pages/instructor/CourseBuilder"));
const CoursePlayer=lazy(()=>import("@/pages/courses/CoursePlayer"));
const StudentDashboard=lazy(()=>import("@/pages/student/Dashboard"));
const InstructorDashboard=lazy(()=>import("@/pages/instructor/Dashboard"));
const Rewards=lazy(()=>import("@/pages/community/Rewards"));
const Moderation=lazy(()=>import("@/pages/community/Moderation"));

const ProtectedRoute = ({ children, roles }) => {
  const { isAuthenticated, user } = useAuthStore();
  const location=useLocation();
  if (!isAuthenticated) return <Navigate to="/login" state={{from:{pathname:location.pathname}}} replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  const { isDark } = useUIStore();
  useSocket(); // initialize socket connection

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  return (
    <MotionConfig reducedMotion="user"><BrowserRouter>
      <Suspense fallback={<div role="status" className="p-8 text-center">Loading workspace…</div>}><Routes>
        {/* Public routes */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<CourseCatalog />} />
          <Route path="/courses/:slug" element={<CourseDetail />} />
          <Route path="/certificates/verify/:id" element={<VerifyCertificate />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route path="/ai" element={<ProtectedRoute roles={["student"]}><StudyStudio /></ProtectedRoute>} />
          <Route path="/purchases" element={<ProtectedRoute roles={["student"]}><Payments /></ProtectedRoute>} />
          <Route path="/assessments" element={<ProtectedRoute roles={["student"]}><AssessmentHub /></ProtectedRoute>} />
          <Route path="/assessments/:courseId" element={<ProtectedRoute roles={["student"]}><AssessmentWorkspace /></ProtectedRoute>} />
          <Route path="/community" element={<ProtectedRoute roles={["student","instructor"]}><CommunityHub /></ProtectedRoute>} />
          <Route path="/community/:courseId" element={<ProtectedRoute roles={["student","instructor","admin"]}><Community /></ProtectedRoute>} />
          <Route path="/achievements" element={<ProtectedRoute roles={["student"]}><Rewards /></ProtectedRoute>} />
          <Route path="/profile" element={<Settings />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/certificates" element={<Certificates />} />
        </Route>
        {/* Student routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={["student", "instructor", "admin"]}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboard />} />
        </Route>

        <Route
          path="/my-courses"
          element={
            <ProtectedRoute roles={["student", "instructor", "admin"]}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboard />} />
        </Route>

        {/* Course Player — full screen, no dashboard sidebar */}
        <Route
          path="/learn/:courseId"
          element={
            <ProtectedRoute roles={["student", "instructor", "admin"]}>
              <CoursePlayer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learn/:courseId/:lessonId"
          element={
            <ProtectedRoute roles={["student", "instructor", "admin"]}>
              <CoursePlayer />
            </ProtectedRoute>
          }
        />

        {/* Instructor routes */}
        <Route
          path="/instructor"
          element={
            <ProtectedRoute roles={["instructor", "admin"]}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<InstructorDashboard />} />
          <Route path="payments" element={<Payments ledger />} />
          <Route path="assessments" element={<AssessmentHub manage />} />
          <Route path="assessments/:courseId" element={<AssessmentWorkspace manage />} />
          <Route path="courses" element={<InstructorDashboard />} />
          <Route path="students" element={<InstructorDashboard />} />
          <Route path="analytics" element={<InstructorDashboard />} />
          <Route path="courses/create" element={<CourseBuilder />} />
          <Route path="courses/:id/edit" element={<CourseBuilder />} />
        </Route>

        {/* Admin routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminDashboard />} />
          <Route path="moderation" element={<Moderation />} />
          <Route path="audit" element={<Audit />} />
          <Route path="payments" element={<Payments ledger />} />
          <Route path="courses" element={<AdminDashboard />} />
          <Route path="categories" element={<AdminDashboard />} />
          <Route path="analytics" element={<AdminDashboard />} />{" "}
          {/* ADD THIS */}
        </Route>

        <Route path="*" element={<div className="max-w-lg mx-auto p-8"><h1 className="text-3xl font-bold mb-4">Page not found</h1><Link className="action" to="/">Back to home</Link></div>} />
      </Routes></Suspense>
    </BrowserRouter></MotionConfig>
  );
}
