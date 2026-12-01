import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

const titles = {
  "/admin": "Admin Overview",
  "/admin/attendance": "Live Attendance Logs",
  "/admin/create-profile": "Create Profile",
  "/admin/salary": "Salary & Attendance",
  "/admin/projects": "Upload Projects",
  "/admin/daily-tasks": "Daily Project Tasks",

  "/hr": "HR Dashboard",
  "/hr/attendance": "Attendance Logs",
  "/hr/profile": "My Profile",
  "/hr/leaves": "Leave Approvals",
  "/hr/sop": "Create SOP",

  "/tl": "Trainer Dashboard",
  "/tl/attendance": "Attendance Logs",
  "/tl/leaves": "Leave Approvals",
  "/tl/projects": "Assigned Projects",
  "/tl/allocations": "Employee Allocation",
  "/tl/assign-tasks": "Daily Task Assign",
  "/tl/submissions": "Employee Task Updates",
};

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const user = JSON.parse(localStorage.getItem("admin_user") || "{}");
  const role = (user?.role || "admin").toLowerCase();

  const title = titles[location.pathname] || "Dashboard";

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar
        role={role}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Topbar
          title={title}
          role={role}
          onMenuClick={() => setSidebarOpen(true)}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
