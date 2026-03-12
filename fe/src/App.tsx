// src/App.tsx
import React, { Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
const CandidateDashboard = React.lazy(() => import("./pages/candidate/Dashboard"));
const RecruitmentDashboard = React.lazy(() => import("./pages/recruitment/Dashboard"));
import ProtectedRoute from "./components/ProtectedRoute";
const Departments = React.lazy(() => import("./pages/Departments"));
const Jobs = React.lazy(() => import("./pages/recruitment/Jobs"));
const JobCreate = React.lazy(() => import("./pages/recruitment/JobCreate"));
const JobDetail = React.lazy(() => import("./pages/recruitment/JobDetails"));
const CandidateJobDetail = React.lazy(() => import("./pages/candidate/JobDetails"));
const CandidateJobs = React.lazy(() => import("./pages/candidate/Jobs"));
const CandidateResume = React.lazy(() => import("./pages/candidate/CandidateResume"));
const CandidateProfile = React.lazy(() => import("./pages/candidate/Profile"));
const UploadCV = React.lazy(() => import("./pages/candidate/UploadCV"));
const CandidateInterviews = React.lazy(() => import("./pages/candidate/InterViews"));

const ViewCV = React.lazy(() => import("./pages/recruitment/ViewCV"));
const RecruiterApplications = React.lazy(() => import("./pages/recruitment/Applications"));
const RecruiterApplicationDetail = React.lazy(() => import("./pages/recruitment/ApplicationDetail"));
const RecruitmentAIReanalyze = React.lazy(() => import("./pages/recruitment/RecruitmentAIReanalyze"));
const RecruitmentAIDownload = React.lazy(() => import("./pages/recruitment/RecruitmentAIDownload"));

// admin pages
const AdminDashboard = React.lazy(() => import("./pages/admin/AdminDashboard"));
const PendingJobPosts = React.lazy(() => import("./pages/admin/PendingJobPosts"));
const AdminUsers = React.lazy(() => import("./pages/admin/AdminUsers"));
const AdminAnalysis = React.lazy(() => import("./pages/admin/AdminAnalysis"));
const AdminSettingsThreshold = React.lazy(() => import("./pages/admin/AdminSettingsThreshold"));

const CandidateApplications = React.lazy(() => import("./pages/candidate/Applications"));
const CandidateApplicationDetail = React.lazy(() => import("./pages/candidate/ApplicationDetail"));
const CandidateJobSuggestions = React.lazy(() => import("./pages/candidate/JobSuggestions"));
const CandidateAnalysis = React.lazy(() => import("./pages/candidate/CandidateAnalysis"));

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={
        <div className="flex justify-center items-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Đang tải...</span>
        </div>
      }>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Routes - Candidate */}
          <Route path="/candidate/dashboard" element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateDashboard />
            </ProtectedRoute>
          } />

          {/* Protected Routes - Recruitment */}
          <Route path="/recruitment/dashboard" element={
            <ProtectedRoute requiredRole="recruiter">
              <RecruitmentDashboard />
            </ProtectedRoute>
          } />
          {/* Admin Routes */}
          <Route path="/admin/dashboard" element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          } />
          <Route path="/admin/job-posts/pending" element={
            <ProtectedRoute requiredRole="admin">
              <PendingJobPosts />
            </ProtectedRoute>
          } />
          <Route path="/admin/users" element={
            <ProtectedRoute requiredRole="admin">
              <AdminUsers />
            </ProtectedRoute>
          } />
          <Route path="/admin/analysis" element={
            <ProtectedRoute requiredRole="admin">
              <AdminAnalysis />
            </ProtectedRoute>
          } />
          <Route path="/admin/settings/threshold" element={
            <ProtectedRoute requiredRole="admin">
              <AdminSettingsThreshold />
            </ProtectedRoute>
          } />

          {/* Common Routes */}
          <Route path="/recruitment/departments" element={
            <ProtectedRoute requiredRole="recruiter">
              <Departments />
            </ProtectedRoute>
          } />

          <Route path="/recruitment/jobs" element={
            <ProtectedRoute requiredRole="recruiter">
              <Jobs />
            </ProtectedRoute>
          } />

          <Route path="/recruitment/jobs/create" element={
            <ProtectedRoute requiredRole="recruiter">
              <JobCreate />
            </ProtectedRoute>
          } />

          <Route path="/recruitment/jobs/:id" element={
            <ProtectedRoute requiredRole="recruiter">
              <JobDetail />
            </ProtectedRoute>
          } />

          <Route path="/recruitment/jobs/:id/edit" element={
            <ProtectedRoute requiredRole="recruiter">
              <JobCreate />
            </ProtectedRoute>
          } />

       
          <Route path="/recruitment/applications/:applicationId/cv" element={
            <ProtectedRoute requiredRole="recruiter">
              <ViewCV />
            </ProtectedRoute>
          } />

          <Route path="/recruitment/applications" element={
            <ProtectedRoute requiredRole="recruiter">
              <RecruiterApplications />
            </ProtectedRoute>
          } />
          <Route path="/recruitment/applications/:id" element={
            <ProtectedRoute requiredRole="recruiter">
              <RecruiterApplicationDetail />
            </ProtectedRoute>
          } />
          <Route path="/recruitment/ai/reanalyze" element={
            <ProtectedRoute requiredRole="recruiter">
              <RecruitmentAIReanalyze />
            </ProtectedRoute>
          } />
          <Route path="/recruitment/ai/download" element={
            <ProtectedRoute requiredRole="recruiter">
              <RecruitmentAIDownload />
            </ProtectedRoute>
          } />

         

          {/* Candidate Routes */}
          <Route path="/candidate/jobs" element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateJobs />
            </ProtectedRoute>
          } />
          <Route path="/candidate/ai/suggestions" element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateJobSuggestions />
            </ProtectedRoute>
          } />
          <Route path="/candidate/analysis" element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateAnalysis />
            </ProtectedRoute>
          } />

          <Route path="/candidate/jobs/:id" element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateJobDetail />
            </ProtectedRoute>
          } />

          <Route path="/candidate/applications" element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateApplications />
            </ProtectedRoute>
          } />
          <Route path="/candidate/applications/:id" element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateApplicationDetail />
            </ProtectedRoute>
          } />

          <Route path="/candidate/resume" element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateResume />
            </ProtectedRoute>
          } />

          <Route path="/candidate/interviews" element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateInterviews />
            </ProtectedRoute>
          } />

          <Route path="/candidate/resume/upload" element={
            <ProtectedRoute requiredRole="candidate">
              <UploadCV />
            </ProtectedRoute>
          } />

          <Route path="/candidate/profile" element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateProfile />
            </ProtectedRoute>
          } />

          {/* Default Redirect */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* 404 Route */}
          <Route path="*" element={
            <div className="flex flex-col items-center justify-center h-screen">
              <h1 className="text-4xl font-bold text-red-600 mb-4">404</h1>
              <p className="text-lg text-gray-600 mb-8">Không tìm thấy trang</p>
              <a href="/login" className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Quay về trang đăng nhập
              </a>
            </div>
          } />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;