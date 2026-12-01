import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login.jsx";

import AdminDashboard from "./pages/admin/AdminDashboard";
import DailyProjectTaskReport from "./pages/ClientProjectTaskDailyReport.jsx";
import ProjectOnboardingAgenda from "./pages/ProjectOnboardingAgenda.jsx";
import AttendanceMonitoring from "./pages/admin/AttendanceMonitoring";
import CreateProfile from "./pages/admin/CreateProfile";
import AdminClientPromises from "./pages/admin/AdminClientPromises.jsx";
import SalaryManagement from "./pages/admin/SalaryManagement";
import ProjectManagement from "./pages/admin/ProjectManagement";
import AddProjectClient from "./pages/admin/AddProjectClient.jsx";
import ActiveClients from "./pages/admin/ActiveClients.jsx";
import LeadGeneration from "./pages/admin/LeadGeneration.jsx";
import InvoiceManagement from "./pages/admin/InvoiceManagement.jsx";
import ExpenseManagement from "./pages/admin/ExpenseManagement.jsx";
import EmployeeLeaveSummary from "./pages/EmployeeLeaveSummary.jsx";
import AdminContentCreators from "./pages/admin/AdminContentCreators.jsx";
import AdminWorkTaskHistory from "./pages/admin/AdminWorkTaskHistory.jsx";
import AdminMarketingEmployees from "./pages/admin/AdminMarketingEmployees.jsx";
import AdminLeadGenerators from "./pages/admin/AdminLeadGenerators.jsx";
import MarketingEmployeeProfile from "./pages/admin/MarketingEmployeeProfile.jsx";
import MarketingManagement from "./pages/tl/MarketingManagement.jsx";

import HrDashboard from "./pages/hr/HrDashboard.jsx";
import HrPunchIn from "./pages/hr/HrPunchIn.jsx";
import HrDailyActiveClientReport from "./pages/hr/HrDailyActiveClientReport.jsx";
import HrProfile from "./pages/hr/HrProfile.jsx";
import HrLeaves from "./pages/hr/HrLeaves.jsx";
import HrSop from "./pages/hr/HrSop.jsx";

import TlDashboard from "./pages/tl/TlDashboard.jsx";
import TlAttendance from "./pages/tl/TlAttendance.jsx";
import TlExpenses from "./pages/tl/TlExpenses.jsx";
import TlLeaves from "./pages/tl/TlLeaves.jsx";
import TlProjects from "./pages/tl/TlProjects.jsx";
import TlEmployeeTaskActivity from "./pages/tl/TlEmployeeTaskActivity.jsx";
import TlAllocations from "./pages/tl/TlAllocations.jsx";
import TlAssignTasks from "./pages/tl/TlAssignTasks.jsx";
import TlAssignCreatorTasks from "./pages/tl/TlAssignCreatorTasks.jsx";
import TlCreatorVideos from "./pages/tl/TlCreatorVideos.jsx";
import TlSubmissions from "./pages/tl/TlSubmissions.jsx";
import TlMeetingCoordinatorTasks from "./pages/tl/TlMeetingCoordinatorTasks.jsx";
import TlLeadGenerators from "./pages/tl/TlLeadGenerators.jsx";
import LeadGeneratorDashboard from "./pages/lead-generator/LeadGeneratorDashboard.jsx";
import MeetingCoordinatorDashboard from "./pages/meeting-coordinator/MeetingCoordinatorDashboard.jsx";

import DailyTasks from "./pages/DailyTasks.jsx";
import Hrms from "./pages/Hrms/Hrms.jsx";
import ContentCreatorDashboard from "./pages/content-creator/ContentCreatorDashboard.jsx";
import EmployeeClientProjects from "./pages/employee/EmployeeClientProjects.jsx";

const getToken = () => {
  return localStorage.getItem("admin_token") || localStorage.getItem("token");
};

const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("admin_user") || "{}");
  } catch {
    return {};
  }
};

const getRolePath = (role = "") => {
  const r = role.toLowerCase().replace(/[\s_-]/g, "");
  if (r === "hr") return "/hr";
  if (r === "trainer" || r === "tl") return "/tl";
  if (r === "leadgenerator") return "/lead-generator/dashboard";
  if (r === "meetingcoordinator") return "/meeting-coordinator/approved-leads";
  if (r === "contentcreator" || r === "creator") {
    return "/content-creator/dashboard";
  }
  if (r === "marketingemployee") return "/marketing/profile";
  if (r === "employee") return "/employee/projects";
  return "/dashboard";
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const token = getToken();
  const user = getUser();
  const role = (user?.role || "").toLowerCase().replace(/[\s_-]/g, "");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles) {
    const normalizedRoles = allowedRoles.map((r) =>
      r.toLowerCase().replace(/[\s_-]/g, ""),
    );
    if (!normalizedRoles.includes(role)) {
      return <Navigate to={getRolePath(role)} replace />;
    }
  }

  return children;
};

const PublicRoute = ({ children }) => {
  const token = getToken();
  const user = getUser();

  if (token) {
    return <Navigate to={getRolePath(user?.role)} replace />;
  }

  return children;
};

const DefaultRedirect = () => {
  const token = getToken();
  const user = getUser();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getRolePath(user?.role)} replace />;
};

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <Routes>
        <Route path="/" element={<DefaultRedirect />} />

        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/client-project-daily-report"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <DailyProjectTaskReport role="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/project-onboarding-agenda"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <ProjectOnboardingAgenda role="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/client-promises"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminClientPromises />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hrms"
          element={
            <ProtectedRoute allowedRoles={["admin", "trainer", "tl"]}>
              <Hrms />
            </ProtectedRoute>
          }
        />
        <Route
          path="/attendance"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AttendanceMonitoring />
            </ProtectedRoute>
          }
        />
        <Route
          path="/expenses"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <ExpenseManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/create-profile"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <CreateProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/content-creators"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminContentCreators />
            </ProtectedRoute>
          }
        />
        <Route
          path="/marketing-employees"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminMarketingEmployees />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lead-generators"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminLeadGenerators />
            </ProtectedRoute>
          }
        />
        <Route
          path="/marketing"
          element={
            <ProtectedRoute allowedRoles={["admin", "trainer", "tl"]}>
              <MarketingManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/marketing/profile"
          element={
            <ProtectedRoute
              allowedRoles={["marketing_employee", "marketing-employee"]}
            >
              <MarketingEmployeeProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/projects"
          element={
            <ProtectedRoute allowedRoles={["employee"]}>
              <EmployeeClientProjects />
            </ProtectedRoute>
          }
        />
        <Route
          path="/work-task-history"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminWorkTaskHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/content-creator/dashboard"
          element={
            <ProtectedRoute
              allowedRoles={["content-creator", "contentcreator", "creator"]}
            >
              <ContentCreatorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lead-generator/dashboard"
          element={
            <ProtectedRoute
              allowedRoles={[
                "lead_generator",
                "lead-generator",
                "leadgenerator",
              ]}
            >
              <LeadGeneratorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/meeting-coordinator/approved-leads"
          element={
            <ProtectedRoute
              allowedRoles={[
                "meeting_coordinator",
                "meeting-coordinator",
                "meetingcoordinator",
              ]}
            >
              <MeetingCoordinatorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/salary"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <SalaryManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <ProjectManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-project-client"
          element={
            <ProtectedRoute allowedRoles={["admin", "trainer", "tl"]}>
              <AddProjectClient />
            </ProtectedRoute>
          }
        />
        <Route
          path="/daily-tasks"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <DailyTasks />
            </ProtectedRoute>
          }
        />
        <Route
          path="/active-clients"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <ActiveClients />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lead-generation"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <LeadGeneration />
            </ProtectedRoute>
          }
        />
        <Route
          path="/invoices"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <InvoiceManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/leave-approvals"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <TlLeaves />
            </ProtectedRoute>
          }
        />
        <Route
          path="/leave-summary"
          element={
            <ProtectedRoute allowedRoles={["admin", "hr", "trainer", "tl"]}>
              <EmployeeLeaveSummary />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr"
          element={
            <ProtectedRoute allowedRoles={["hr", "admin"]}>
              <HrDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hr/punch-in"
          element={
            <ProtectedRoute allowedRoles={["hr", "admin"]}>
              <HrPunchIn />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hr/active-client-report"
          element={
            <ProtectedRoute allowedRoles={["hr", "admin"]}>
              <HrDailyActiveClientReport />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hr/hrms"
          element={
            <ProtectedRoute allowedRoles={["hr", "admin"]}>
              <Hrms />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hr/attendance"
          element={
            <ProtectedRoute allowedRoles={["hr", "admin"]}>
              <AttendanceMonitoring />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hr/profile"
          element={
            <ProtectedRoute allowedRoles={["hr", "admin"]}>
              <HrProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hr/leaves"
          element={
            <ProtectedRoute allowedRoles={["hr", "admin"]}>
              <HrLeaves />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hr/sop"
          element={
            <ProtectedRoute allowedRoles={["hr", "admin"]}>
              <HrSop />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hr/daily-tasks"
          element={
            <ProtectedRoute allowedRoles={["hr", "admin"]}>
              <DailyTasks />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tl"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl", "admin"]}>
              <TlDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/client-project-daily-report"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl"]}>
              <DailyProjectTaskReport role="trainer" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/project-onboarding-agenda"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl"]}>
              <ProjectOnboardingAgenda role="trainer" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/attendance"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl", "admin"]}>
              <TlAttendance />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/expenses"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl"]}>
              <TlExpenses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/leaves"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl", "admin"]}>
              <TlLeaves />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/projects"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl", "admin"]}>
              <TlProjects />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/employee-task-activity"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl", "admin"]}>
              <TlEmployeeTaskActivity />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/allocations"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl", "admin"]}>
              <TlAllocations />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/assign-tasks"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl", "admin"]}>
              <TlAssignTasks />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/content-creator-tasks"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl", "admin"]}>
              <TlAssignCreatorTasks />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/creator-videos"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl", "admin"]}>
              <TlCreatorVideos />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/meeting-coordinator-tasks"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl"]}>
              <TlMeetingCoordinatorTasks />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/lead-generators"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl"]}>
              <TlLeadGenerators />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/submissions"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl", "admin"]}>
              <TlSubmissions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tl/daily-tasks"
          element={
            <ProtectedRoute allowedRoles={["trainer", "tl", "admin"]}>
              <DailyTasks />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<DefaultRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
