import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  UserPlus,
  CalendarCheck,
  DollarSign,
  FolderPlus,
  ListTodo,
  LogOut,
  FolderGit2,
  CalendarOff,
  User,
  FileText,
  Users2,
  ClipboardCheck,
  UserCheck,
  CalendarRange,
  ClipboardList,
  X,
  UserSearch,
  FileSpreadsheet,
  Video,
  Megaphone,
  Receipt,
} from "lucide-react";
import logo from "../assets/logo.png";

const Sidebar = ({ role: propRole }) => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const user = JSON.parse(localStorage.getItem("admin_user") || "{}");
  const role = (propRole || user?.role || "admin")
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  useEffect(() => {
    const handleToggle = () => setIsOpen((prev) => !prev);
    const handleClose = () => setIsOpen(false);

    window.addEventListener("toggle-erp-sidebar", handleToggle);
    window.addEventListener("close-erp-sidebar", handleClose);

    return () => {
      window.removeEventListener("toggle-erp-sidebar", handleToggle);
      window.removeEventListener("close-erp-sidebar", handleClose);
    };
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    navigate("/login", { replace: true });
  };

  const adminNavItems = [
    { label: "Admin Overview", icon: LayoutDashboard, path: "/dashboard" },
    {
      label: "Monthly Project Agenda",
      icon: CalendarRange,
      path: "/project-onboarding-agenda",
    },
    {
      label: "Daily Project Task Report",
      icon: ClipboardCheck,
      path: "/client-project-daily-report",
    },
    { label: "HRMS", icon: CalendarRange, path: "/hrms" },
    { label: "Active Clients", icon: UserCheck, path: "/active-clients" },
    {
      label: "Live Attendance Logs",
      icon: CalendarCheck,
      path: "/attendance",
    },
    { label: "Create Profile", icon: UserPlus, path: "/create-profile" },
    {
      label: "Content Creators",
      icon: Video,
      path: "/content-creators",
    },
    {
      label: "Marketing Employees",
      icon: Megaphone,
      path: "/marketing-employees",
    },
    {
      label: "Marketing Targets & Reviews",
      icon: ClipboardCheck,
      path: "/marketing",
    },
    {
      label: "Lead Generators & Rates",
      icon: UserSearch,
      path: "/lead-generators",
    },
    { label: "Salary & Attendance", icon: DollarSign, path: "/salary" },
    { label: "Expense Management", icon: Receipt, path: "/expenses" },
    {
      label: "Work Task History",
      icon: ClipboardList,
      path: "/work-task-history",
    },
    {
      label: "Leave Approvals",
      icon: CalendarOff,
      path: "/leave-approvals",
    },
    {
      label: "Employee Leave Summary",
      icon: CalendarRange,
      path: "/leave-summary",
    },
    { label: "Lead Generation", icon: UserSearch, path: "/lead-generation" },
    { label: "Invoice & Bill Gen", icon: FileSpreadsheet, path: "/invoices" },
  ];

  const hrNavItems = [
    { label: "HR Dashboard", icon: LayoutDashboard, path: "/hr" },
    { label: "HRMS", icon: CalendarRange, path: "/hr/hrms" },
    {
      label: "Active Client Report",
      icon: ClipboardList,
      path: "/hr/active-client-report",
    },
    { label: "Attendance Logs", icon: CalendarCheck, path: "/hr/attendance" },
    { label: "My Profile", icon: User, path: "/hr/profile" },
    { label: "Leave Approvals", icon: CalendarOff, path: "/hr/leaves" },
    {
      label: "Employee Leave Summary",
      icon: CalendarRange,
      path: "/leave-summary",
    },
    { label: "Create SOP", icon: FileText, path: "/hr/sop" },
    { label: "Daily Tasks", icon: ListTodo, path: "/hr/daily-tasks" },
  ];

  const trainerNavItems = [
    { label: "Trainer Dashboard", icon: LayoutDashboard, path: "/tl" },
    {
      label: "Monthly Project Agenda",
      icon: CalendarRange,
      path: "/tl/project-onboarding-agenda",
    },
    {
      label: "Client & Project Directory",
      icon: FolderPlus,
      path: "/add-project-client",
    },
    { label: "HRMS", icon: CalendarRange, path: "/hrms" },
    {
      label: "Marketing Targets & Reviews",
      icon: Megaphone,
      path: "/marketing",
    },
    { label: "Attendance Logs", icon: CalendarCheck, path: "/tl/attendance" },
    { label: "Expense Requests", icon: Receipt, path: "/tl/expenses" },
    { label: "Leave Approvals", icon: CalendarOff, path: "/tl/leaves" },
    {
      label: "Employee Leave Summary",
      icon: CalendarRange,
      path: "/leave-summary",
    },
    { label: "Assigned Projects", icon: FolderGit2, path: "/tl/projects" },
    { label: "Assign Tasks", icon: ClipboardList, path: "/tl/assign-tasks" },
    {
      label: "Daily Project Task Report",
      icon: ClipboardCheck,
      path: "/tl/client-project-daily-report",
    },
    {
      label: "Employee Task Activity",
      icon: ClipboardCheck,
      path: "/tl/employee-task-activity",
    },
    {
      label: "Assign Creator Tasks",
      icon: Video,
      path: "/tl/content-creator-tasks",
    },
    {
      label: "Creator Video Reviews",
      icon: ClipboardCheck,
      path: "/tl/creator-videos",
    },
    {
      label: "Meeting Coordinator Tasks",
      icon: CalendarRange,
      path: "/tl/meeting-coordinator-tasks",
    },
    {
      label: "Lead Generators",
      icon: UserSearch,
      path: "/tl/lead-generators",
    },
    { label: "Employee Allocation", icon: Users2, path: "/tl/allocations" },
    { label: "Daily Tasks", icon: ListTodo, path: "/tl/daily-tasks" },
    {
      label: "Employee Task Updates",
      icon: ClipboardCheck,
      path: "/tl/submissions",
    },
  ];

  const contentCreatorNavItems = [
    {
      label: "Creator Dashboard",
      icon: LayoutDashboard,
      path: "/content-creator/dashboard",
    },
  ];

  const marketingEmployeeNavItems = [
    { label: "My Profile", icon: User, path: "/marketing/profile" },
  ];

  const employeeNavItems = [
    {
      label: "My Client Projects",
      icon: FolderGit2,
      path: "/employee/projects",
    },
  ];

  const leadGeneratorNavItems = [
    {
      label: "Lead Dashboard",
      icon: LayoutDashboard,
      path: "/lead-generator/dashboard",
    },
  ];

  const meetingCoordinatorNavItems = [
    {
      label: "Approved Leads",
      icon: ClipboardCheck,
      path: "/meeting-coordinator/approved-leads",
    },
  ];

  const currentNavItems =
    role === "admin"
      ? adminNavItems
      : role === "hr"
        ? hrNavItems
        : role === "contentcreator" || role === "creator"
          ? contentCreatorNavItems
          : role === "marketingemployee"
            ? marketingEmployeeNavItems
            : role === "employee"
              ? employeeNavItems
            : role === "leadgenerator"
              ? leadGeneratorNavItems
            : role === "meetingcoordinator"
              ? meetingCoordinatorNavItems
            : trainerNavItems;

  const roleLabel =
    role === "admin"
      ? "SUPER ADMIN"
      : role === "hr"
        ? "HR MANAGER"
        : role === "contentcreator" || role === "creator"
          ? "CONTENT CREATOR"
          : role === "marketingemployee"
            ? "MARKETING EMPLOYEE"
            : role === "employee"
              ? "EMPLOYEE"
          : role === "meetingcoordinator"
            ? "MEETING COORDINATOR"
      : role === "leadgenerator"
          ? "LEAD GENERATOR"
          : "TECHNICAL TRAINER";

  const roleBadgeStyle =
    role === "admin"
      ? "bg-sky-50 text-sky-600 border-sky-100"
      : role === "hr"
        ? "bg-purple-50 text-purple-600 border-purple-100"
        : role === "employee"
          ? "bg-indigo-50 text-indigo-600 border-indigo-100"
        : role === "contentcreator" || role === "creator"
          ? "bg-rose-50 text-rose-600 border-rose-100"
          : role === "marketingemployee"
            ? "bg-amber-50 text-amber-700 border-amber-100"
          : "bg-emerald-50 text-emerald-600 border-emerald-100";

  const getActiveTabStyle = () => {
    if (role === "hr") {
      return "bg-purple-600 text-white shadow-md shadow-purple-600/20";
    }
    if (role === "tl" || role === "trainer") {
      return "bg-emerald-600 text-white shadow-md shadow-emerald-600/20";
    }
    if (role === "contentcreator" || role === "creator") {
      return "bg-rose-600 text-white shadow-md shadow-rose-600/20";
    }
    if (role === "marketingemployee") {
      return "bg-amber-600 text-white shadow-md shadow-amber-600/20";
    }
    return "bg-sky-500 text-white shadow-md shadow-sky-500/25";
  };

  return (
    <>
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 h-screen bg-white border-r border-slate-100 flex flex-col justify-between p-5 shrink-0 transition-transform duration-300 ease-in-out lg:sticky lg:top-0 lg:translate-x-0 ${
          isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full min-h-0 overflow-hidden">
          <div className="flex items-center justify-between px-2 py-3 mb-4">
            <div className="flex items-center gap-3">
              <img
                src={logo}
                alt="Ecurve Logo"
                className="h-8 sm:h-9 object-contain"
              />
              <div>
                <h2 className="text-sm font-bold text-slate-800 tracking-wide">
                  ECURVE ERP
                </h2>
                <span
                  className={`text-[9px] sm:text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${roleBadgeStyle}`}
                >
                  {roleLabel}
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="space-y-1.5 overflow-y-auto pr-1 flex-1 min-h-0">
            {currentNavItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path;

              return (
                <button
                  key={item.label}
                  onClick={() => navigate(item.path)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? getActiveTabStyle()
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
