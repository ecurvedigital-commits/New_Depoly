import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import { Search, Loader2, X } from "lucide-react";
import { getAttendanceRecords } from "../../service/api/attendance";

const AttendanceMonitoring = () => {
  const [viewType, setViewType] = useState("daily");
  const [selectedRole, setSelectedRole] = useState("");
  const [selectedDept, setSelectedDept] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalImage, setModalImage] = useState(null);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const params = { view: viewType };

      if (selectedRole) {
        params.role = selectedRole;
      }

      if (selectedDept !== "All") {
        params.department = selectedDept;
      }

      const res = await getAttendanceRecords(params);
      if (res?.success && Array.isArray(res?.data)) {
        setRecords(res.data);
      } else {
        setRecords([]);
      }
    } catch (err) {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [viewType, selectedRole, selectedDept]);

  const filteredRecords = records.filter((item) => {
    const user = item.userId || {};
    const nameMatch = (user.name || "")
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const roleMatch = (user.designation || user.role || "")
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    return nameMatch || roleMatch;
  });

  const presentCount = records.filter(
    (r) => r.status === "punched-in" || r.status === "punched-out",
  ).length;
  const activeCount = records.filter((r) => r.status === "punched-in").length;

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Live Attendance & Punch Logs" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-1">
              <span className="text-xs font-semibold text-slate-400">
                Total Attendance Logs
              </span>
              <h3 className="text-2xl font-extrabold text-slate-900 font-mono">
                {records.length}
              </h3>
              <p className="text-[11px] text-slate-400">
                Retrieved for {viewType} view
              </p>
            </div>

            <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-1">
              <span className="text-xs font-semibold text-slate-400">
                Currently Active
              </span>
              <h3 className="text-2xl font-extrabold text-emerald-600 font-mono">
                {activeCount}
              </h3>
              <p className="text-[11px] text-emerald-600 font-medium">
                Currently working
              </p>
            </div>

            <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-1">
              <span className="text-xs font-semibold text-slate-400">
                Recorded Sessions
              </span>
              <h3 className="text-2xl font-extrabold text-sky-600 font-mono">
                {presentCount}
              </h3>
              <p className="text-[11px] text-slate-400">
                Total present check-ins
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 rounded-2xl w-fit">
                {[
                  { id: "daily", label: "Daily (Today)" },
                  { id: "weekly", label: "Weekly" },
                  { id: "monthly", label: "Monthly" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setViewType(tab.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      viewType === tab.id
                        ? "bg-sky-500 text-white shadow-md shadow-sky-500/25"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                  {[
                    { label: "All Roles", value: "" },
                    { label: "Employees", value: "employee" },
                    { label: "HR", value: "hr" },
                    { label: "Trainers", value: "trainer" },
                  ].map((filter) => (
                    <button
                      key={filter.value}
                      onClick={() => setSelectedRole(filter.value)}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        selectedRole === filter.value
                          ? "bg-white text-slate-900 shadow-sm font-bold"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>

                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:border-sky-500"
                >
                  <option value="All">All Departments</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Training & Development">Training & Dev</option>
                  <option value="Learning & Development">Learning & Dev</option>
                  <option value="Human Resources">Human Resources</option>
                  <option value="UI/UX Design">UI/UX Design</option>
                </select>

                <div className="relative flex items-center">
                  <Search className="absolute left-3.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search staff..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 w-44"
                  />
                </div>
              </div>
            </div>

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2">
                <Loader2 className="h-6 w-6 animate-spin text-sky-500" />
                <span className="text-xs">Loading attendance records...</span>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No attendance logs found for current selection.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-4">Staff Member</th>
                      <th className="py-3 px-4">Department & Role</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Punch In Image</th>
                      <th className="py-3 px-4">Punch In Time</th>
                      <th className="py-3 px-4">Punch Out Image</th>
                      <th className="py-3 px-4">Punch Out Time</th>
                      <th className="py-3 px-4">Total Duration</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredRecords.map((item) => {
                      const user = item.userId || {};
                      const isPunchedIn = item.status === "punched-in";

                      return (
                        <tr
                          key={item._id}
                          className="hover:bg-slate-50/60 transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              {user.profilePhoto ? (
                                <img
                                  src={user.profilePhoto}
                                  alt={user.name}
                                  className="h-9 w-9 rounded-full object-cover border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-sky-400 to-blue-600 text-white font-bold flex items-center justify-center text-xs uppercase shrink-0">
                                  {(user.name || "EM").slice(0, 2)}
                                </div>
                              )}
                              <div>
                                <p className="font-bold text-slate-900">
                                  {user.name || "Unnamed"}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  {user.email}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-slate-700">
                              {user.department || "--"}
                            </p>
                            <span className="text-[10px] font-bold uppercase text-sky-600 bg-sky-50 px-2 py-0.5 rounded-md inline-block mt-0.5">
                              {user.role || "Staff"}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 font-mono font-medium text-slate-600">
                            {item.fullDateString ||
                              `${item.day}, ${item.month} ${item.date}, ${item.year}`}
                          </td>

                          <td className="py-3.5 px-4">
                            {item.punchInImage ? (
                              <img
                                src={item.punchInImage}
                                alt="Punch In"
                                onClick={() => setModalImage(item.punchInImage)}
                                className="h-9 w-9 rounded-lg object-cover border border-slate-200 cursor-pointer hover:opacity-80 transition-opacity shrink-0"
                              />
                            ) : (
                              <span className="text-slate-400 text-[11px]">
                                --
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="font-mono font-bold text-slate-800 flex items-center gap-1.5">
                              {isPunchedIn && (
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                </span>
                              )}
                              <span
                                className={
                                  isPunchedIn
                                    ? "text-emerald-600"
                                    : "text-slate-800"
                                }
                              >
                                {item.time || "--:--:--"}
                              </span>
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            {item.punchOutImage ? (
                              <img
                                src={item.punchOutImage}
                                alt="Punch Out"
                                onClick={() =>
                                  setModalImage(item.punchOutImage)
                                }
                                className="h-9 w-9 rounded-lg object-cover border border-slate-200 cursor-pointer hover:opacity-80 transition-opacity shrink-0"
                              />
                            ) : (
                              <span className="text-slate-400 text-[11px]">
                                --
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 font-mono font-semibold text-slate-500">
                            {item.punchOutFormattedTime || "--:--:--"}
                          </td>

                          <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                            {item.totalHours ||
                              (isPunchedIn ? "In Session" : "--")}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <span
                              className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${
                                isPunchedIn
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : item.status === "punched-out"
                                    ? "bg-sky-50 text-sky-700 border-sky-200"
                                    : "bg-slate-50 text-slate-600 border-slate-200"
                              }`}
                            >
                              {item.status || "Active"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {modalImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative max-w-lg w-full bg-white rounded-3xl p-4 shadow-2xl flex flex-col items-center">
            <button
              onClick={() => setModalImage(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-sm font-bold text-slate-800 mb-3 self-start pl-2">
              Attendance Snapshot
            </h3>
            <img
              src={modalImage}
              alt="Preview"
              className="max-h-[75vh] w-auto rounded-2xl object-contain border border-slate-100 shadow-inner"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceMonitoring;
