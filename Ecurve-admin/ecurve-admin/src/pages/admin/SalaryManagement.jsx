import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  CalendarCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Calendar,
  Building,
  Briefcase,
  User,
} from "lucide-react";
import { getAdminUsers } from "../../service/api/users";
import { getStaffReview, adjustSalary } from "../../service/api/salary";

const SalaryManagement = () => {
  const [staffList, setStaffList] = useState([]);
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [reviewData, setReviewData] = useState(null);

  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingReview, setLoadingReview] = useState(false);
  const [adjustLoading, setAdjustLoading] = useState(false);

  const [salaryInput, setSalaryInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successToast, setSuccessToast] = useState("");

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await getAdminUsers();
      if (res?.success && Array.isArray(res?.users) && res.users.length > 0) {
        setStaffList(res.users);
        setSelectedStaffId(res.users[0]._id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchReview = async (userId) => {
    if (!userId) return;
    setLoadingReview(true);
    setErrorMsg("");
    try {
      const res = await getStaffReview(userId);
      if (res?.success && res?.data) {
        setReviewData(res.data);
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Failed to fetch staff review details",
      );
    } finally {
      setLoadingReview(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedStaffId) {
      fetchReview(selectedStaffId);
    }
  }, [selectedStaffId]);

  const handleUpdateSalary = async (e) => {
    e.preventDefault();
    if (!salaryInput || !selectedStaffId) return;

    setErrorMsg("");
    setAdjustLoading(true);

    try {
      const res = await adjustSalary(selectedStaffId, Number(salaryInput));
      if (res?.success) {
        setSuccessToast(res.message || "Salary updated successfully!");
        setSalaryInput("");

        fetchReview(selectedStaffId);

        setTimeout(() => {
          setSuccessToast("");
        }, 3500);
      } else {
        setErrorMsg(res?.message || "Failed to update salary");
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Error occurred while updating salary",
      );
    } finally {
      setAdjustLoading(false);
    }
  };

  const staff = reviewData?.staff;
  const attendance = reviewData?.monthlyAttendanceSummary;

  return (
    <div className="min-h-screen bg-white flex relative">
      {successToast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-white border border-emerald-200 text-emerald-700 px-5 py-3.5 rounded-2xl shadow-xl shadow-emerald-500/10 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <p className="text-sm font-bold text-slate-800">Success</p>
            <p className="text-xs text-slate-500">{successToast}</p>
          </div>
        </div>
      )}

      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Salary & Monthly Attendance" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Select Staff Member
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Review this month's attendance ratio and adjust monthly salary
              </p>
            </div>

            <div className="relative">
              <select
                value={selectedStaffId}
                disabled={loadingUsers}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-sky-500 min-w-64 cursor-pointer disabled:opacity-60"
              >
                {loadingUsers ? (
                  <option>Loading staff list...</option>
                ) : (
                  staffList.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.role.toUpperCase()} -{" "}
                      {s.department || "Staff"})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {loadingReview ? (
            <div className="py-24 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="h-7 w-7 animate-spin text-sky-500" />
              <span className="text-xs">
                Fetching staff attendance & salary details...
              </span>
            </div>
          ) : !reviewData ? (
            <div className="py-16 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              Please select a staff member to view details.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-3.5">
                  {staff?.profilePhoto ? (
                    <img
                      src={staff.profilePhoto}
                      alt={staff.name}
                      className="h-14 w-14 rounded-2xl object-cover border border-slate-200 shrink-0 shadow-sm"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-sky-400 to-blue-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
                      {staff?.name?.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h4 className="font-bold text-slate-900 text-base">
                      {staff?.name}
                    </h4>
                    <p className="text-xs text-slate-400">{staff?.email}</p>
                    <span className="text-[10px] font-bold text-sky-600 uppercase bg-sky-50 border border-sky-100 px-2 py-0.5 rounded-md mt-1 inline-block">
                      {staff?.role}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 space-y-3 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Building className="h-3.5 w-3.5 text-slate-400" />
                      <span>Department</span>
                    </span>
                    <span className="font-semibold text-slate-800">
                      {staff?.department || "--"}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                      <span>Designation</span>
                    </span>
                    <span className="font-semibold text-slate-800">
                      {staff?.designation || "--"}
                    </span>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-50">
                    <span className="text-slate-400">Current Fixed Salary</span>
                    <span className="font-mono font-extrabold text-emerald-600 text-base">
                      {staff?.currentSalaryFormatted ||
                        `₹${Number(staff?.currentSalary || 0).toLocaleString("en-IN")}`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <CalendarCheck className="h-4 w-4 text-emerald-500" />
                  <span>
                    {attendance?.month} {attendance?.year} Attendance Summary
                  </span>
                </div>

                <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl text-center space-y-1">
                  <span className="text-xs font-semibold text-emerald-700">
                    Days Present This Month
                  </span>
                  <h3 className="text-4xl font-extrabold text-emerald-600 font-mono">
                    {attendance?.daysPresentCount || 0}{" "}
                    <span className="text-sm font-normal text-slate-400">
                      / {attendance?.totalWorkingDays || 26} Days
                    </span>
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-center">
                    <span className="text-slate-400 block text-[11px]">
                      Approved Leaves
                    </span>
                    <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                      {attendance?.approvedLeavesText ||
                        `${attendance?.approvedLeavesCount || 0} Days`}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-center">
                    <span className="text-slate-400 block text-[11px]">
                      Attendance Ratio
                    </span>
                    <span className="font-bold text-sky-600 text-sm mt-0.5 block font-mono">
                      {attendance?.attendanceRatio ||
                        `${attendance?.attendanceRatioNumber || 0}%`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Set Monthly Salary
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Adjust employee compensation directly in salary model
                  </p>
                </div>

                <form
                  onSubmit={handleUpdateSalary}
                  className="space-y-4 text-xs"
                >
                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">
                      Enter Salary Amount (₹)
                    </label>
                    <input
                      type="number"
                      required
                      placeholder={`Current: ₹${staff?.currentSalary || ""}`}
                      value={salaryInput}
                      onChange={(e) => setSalaryInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500 font-mono text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={adjustLoading}
                    className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl shadow-md shadow-emerald-500/20 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {adjustLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <span>
                        Update Salary for{" "}
                        {staff?.name?.split(" ")[0] || "Staff"}
                      </span>
                    )}
                  </button>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default SalaryManagement;
