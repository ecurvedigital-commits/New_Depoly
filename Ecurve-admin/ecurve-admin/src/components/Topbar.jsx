import { Bell, Search, Menu } from "lucide-react";

const Topbar = ({ title, role: propRole }) => {
  const user = JSON.parse(localStorage.getItem("admin_user") || "{}");
  const userName = user?.name || "Harshit";
  const userRole = propRole || user?.role || "trainer";
  const userDesignation =
    user?.designation ||
    (userRole === "trainer" ? "Senior Technical Trainer" : userRole);
  const userPhoto = user?.profilePhoto;

  const handleToggleSidebar = () => {
    window.dispatchEvent(new CustomEvent("toggle-erp-sidebar"));
  };

  const avatarGradient =
    userRole === "admin"
      ? "from-sky-500 to-blue-600"
      : userRole === "hr"
        ? "from-purple-500 to-indigo-600"
        : "from-emerald-500 to-teal-600";

  return (
    <header className="h-16 bg-white border-b border-slate-100 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={handleToggleSidebar}
          className="p-2 -ml-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden cursor-pointer shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <div className="relative hidden md:flex items-center">
          <Search className="absolute left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search here..."
            className="pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-emerald-500 w-44 lg:w-64 transition-all"
          />
        </div>

        <button className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 relative cursor-pointer shrink-0">
          <Bell className="h-4 w-4" />
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-emerald-500" />
        </button>

        <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-slate-200">
          {userPhoto ? (
            <img
              src={userPhoto}
              alt={userName}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl object-cover border border-slate-200 shadow-sm shrink-0"
            />
          ) : (
            <div
              className={`h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-tr ${avatarGradient} flex items-center justify-center text-white font-bold text-xs uppercase shadow-sm shrink-0`}
            >
              {userName.slice(0, 2)}
            </div>
          )}

          <div className="hidden sm:block text-left max-w-[120px] lg:max-w-none">
            <p className="text-xs font-bold text-slate-800 truncate">
              {userName}
            </p>
            <p className="text-[10px] text-slate-400 uppercase font-semibold truncate">
              {userDesignation}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
