import { useState, useRef, useEffect, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  Wallet,
  BarChart3,
  Menu,
  Loader2,
  LogIn,
  LogOut,
  Save,
  X,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import {
  getHrmsEmployees,
  getHrmsMonthlyReport,
  getHrmsYearlyReport,
} from "../../service/api/hrms";
import {
  correctTrainerAttendance,
  getAttendanceRecords,
  getTrainerAttendanceEmployees,
} from "../../service/api/attendance";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const getEmployeeRows = (response, excludeTrainer = false) => {
  const rows = [
    Array.isArray(response) ? response : null,
    response?.employees,
    response?.users,
    response?.data?.employees,
    response?.data?.users,
    response?.data?.results,
    response?.data,
  ].find(Array.isArray);
  const trainer = response?.trainer || response?.data?.trainer;
  const trainerId = trainer?._id || trainer?.id;
  const uniqueEmployees = new Map();

  [...(rows || [])].forEach((person) => {
    const employee = person?.user || person?.employee || person;
    const id = employee?._id || employee?.id;
    const role = String(employee?.role || "").toLowerCase();
    if (
      !id ||
      String(id) === String(trainerId || "") ||
      (excludeTrainer && (role === "trainer" || role === "tl"))
    ) {
      return;
    }
    uniqueEmployees.set(String(id), {
      ...employee,
      _id: employee._id || employee.id,
    });
  });

  return Array.from(uniqueEmployees.values());
};

const getAttendanceRows = (response) => {
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.records)) return response.records;
  if (Array.isArray(response?.data?.records)) return response.data.records;
  return [];
};

const toTimeInput = (timestamp, time) => {
  if (timestamp) {
    const parsed = new Date(timestamp);
    if (!Number.isNaN(parsed.getTime())) {
      return `${String(parsed.getHours()).padStart(2, "0")}:${String(
        parsed.getMinutes(),
      ).padStart(2, "0")}`;
    }
  }

  const matchedTime = String(time || "").match(
    /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i,
  );
  if (!matchedTime) return "";
  let hours = Number(matchedTime[1]);
  const meridiem = matchedTime[3]?.toUpperCase();
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${matchedTime[2]}`;
};

const Hrms = () => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState({});
  const [summaryData, setSummaryData] = useState({
    workingDays: 0,
    weekends: 0,
    present: 0,
    absent: 0,
    halfDay: 0,
    leaves: 0,
  });
  const [salaryData, setSalaryData] = useState({
    base: 0,
    perDayRate: 0,
    payableDays: 0,
    totalEarnedSalary: 0,
    deduction: 0,
  });
  const [metaData, setMetaData] = useState({
    daysInMonth: 31,
    firstDayIndex: 0,
  });
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [employeesError, setEmployeesError] = useState("");
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportMode, setReportMode] = useState("monthly");
  const [yearlyData, setYearlyData] = useState(null);
  const [loadingYearlyReport, setLoadingYearlyReport] = useState(false);
  const [yearlyReportError, setYearlyReportError] = useState("");
  const [correctionDay, setCorrectionDay] = useState(null);
  const [correctionRecord, setCorrectionRecord] = useState(null);
  const [correctionForm, setCorrectionForm] = useState({
    punchInTime: "",
    punchOutTime: "",
  });
  const [loadingCorrection, setLoadingCorrection] = useState(false);
  const [savingCorrection, setSavingCorrection] = useState(false);
  const [correctionError, setCorrectionError] = useState("");
  const [correctionNotice, setCorrectionNotice] = useState("");
  const dropdownRef = useRef(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggleSidebar = () => {
    window.dispatchEvent(new CustomEvent("toggle-erp-sidebar"));
  };

  const fetchEmployees = async () => {
    let response;
    let requestError;
    try {
      setLoadingEmployees(true);
      setEmployeesError("");

      try {
        response = await getHrmsEmployees();
      } catch (error) {
        requestError = error;
      }

      let employeeRows =
        response?.success === false ? [] : getEmployeeRows(response);
      if (employeeRows.length === 0) {
        try {
          response = await getTrainerAttendanceEmployees();
          employeeRows =
            response?.success === false
              ? []
              : getEmployeeRows(response, true);
        } catch (error) {
          requestError = error;
        }
      }

      if (employeeRows.length > 0) {
        setEmployees(employeeRows);
        setSelectedEmp((current) =>
          employeeRows.find((employee) => employee._id === current?._id) ||
          employeeRows[0],
        );
      } else {
        setEmployees([]);
        setSelectedEmp(null);
        setEmployeesError(
          response?.message ||
            requestError?.response?.data?.message ||
            requestError?.message ||
            "No employees were returned for this account.",
        );
      }
    } catch (error) {
      setEmployees([]);
      setSelectedEmp(null);
      setEmployeesError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load employees.",
      );
    } finally {
      setLoadingEmployees(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchMonthlyReport = useCallback(async () => {
    if (!selectedEmp?._id) return;
    try {
      setLoadingReport(true);
      const res = await getHrmsMonthlyReport(
        selectedEmp._id,
        MONTHS[month],
        year,
      );
      if (res.success && res.data) {
        setCalendarData(res.data.calendar || {});
        setSummaryData(
          res.data.summary || {
            workingDays: 0,
            weekends: 0,
            present: 0,
            absent: 0,
            halfDay: 0,
            leaves: 0,
          },
        );
        setSalaryData(
          res.data.salary || {
            base: 0,
            perDayRate: 0,
            payableDays: 0,
            totalEarnedSalary: 0,
            deduction: 0,
          },
        );
        setMetaData(
          res.data.meta || {
            daysInMonth: new Date(year, month + 1, 0).getDate(),
            firstDayIndex: new Date(year, month, 1).getDay(),
          },
        );
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingReport(false);
    }
  }, [selectedEmp, month, year]);

  const handleOpenCorrection = async (dayNum) => {
    if (!selectedEmp?._id) return;

    setCorrectionDay(dayNum);
    setCorrectionRecord(null);
    setCorrectionForm({ punchInTime: "", punchOutTime: "" });
    setCorrectionError("");
    setCorrectionNotice("");
    setLoadingCorrection(true);

    try {
      const response = await getAttendanceRecords({
        view: "daily",
        date: String(dayNum),
        month: MONTHS[month],
        year,
        userId: selectedEmp._id,
      });
      if (response?.success === false) {
        throw new Error(response.message || "Unable to load attendance record.");
      }

      const rows = getAttendanceRows(response);
      const matchingRecord =
        rows.find((row) => {
          const userId =
            typeof row.userId === "object" ? row.userId?._id : row.userId;
          return String(userId || "") === String(selectedEmp._id);
        }) || (rows.length === 1 ? rows[0] : null);

      if (!matchingRecord?._id) {
        setCorrectionError(
          "No attendance record exists for this employee and date. Only existing records can be corrected.",
        );
        return;
      }

      setCorrectionRecord(matchingRecord);
      setCorrectionForm({
        punchInTime: toTimeInput(
          matchingRecord.punchInTime,
          matchingRecord.time || matchingRecord.inTime,
        ),
        punchOutTime: toTimeInput(
          matchingRecord.punchOutTime,
          matchingRecord.punchOutFormattedTime || matchingRecord.outTime,
        ),
      });
    } catch (error) {
      setCorrectionError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load attendance record.",
      );
    } finally {
      setLoadingCorrection(false);
    }
  };

  const handleSaveCorrection = async (event) => {
    event.preventDefault();
    if (!correctionRecord?._id || !correctionForm.punchInTime) {
      setCorrectionError("Punch-in date and time are required.");
      return;
    }

    setSavingCorrection(true);
    setCorrectionError("");
    try {
      const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(
        correctionDay,
      ).padStart(2, "0")}`;
      const response = await correctTrainerAttendance(correctionRecord._id, {
        punchInTime: new Date(
          `${date}T${correctionForm.punchInTime}`,
        ).toISOString(),
        punchOutTime: correctionForm.punchOutTime
          ? new Date(
              `${date}T${correctionForm.punchOutTime}`,
            ).toISOString()
          : null,
      });
      if (response?.success === false) {
        throw new Error(response.message || "Unable to correct attendance.");
      }

      setCorrectionDay(null);
      setCorrectionRecord(null);
      setCorrectionNotice(
        response?.message || "Attendance corrected successfully.",
      );
      await fetchMonthlyReport();
    } catch (error) {
      setCorrectionError(
        error.response?.data?.message ||
          error.message ||
          "Unable to correct attendance.",
      );
    } finally {
      setSavingCorrection(false);
    }
  };

  useEffect(() => {
    fetchMonthlyReport();
  }, [fetchMonthlyReport]);

  useEffect(() => {
    if (!selectedEmp?._id || reportMode !== "yearly") return undefined;

    let active = true;
    const fetchYearlyReport = async () => {
      try {
        const res = await getHrmsYearlyReport(selectedEmp._id, year);
        if (!active) return;
        if (res.success && res.data) {
          setYearlyData(res.data);
        } else {
          setYearlyData(null);
          setYearlyReportError(
            res?.message || "Failed to load yearly report.",
          );
        }
      } catch (error) {
        if (active) {
          setYearlyData(null);
          setYearlyReportError(
            error.response?.data?.message || "Failed to load yearly report.",
          );
        }
      } finally {
        if (active) setLoadingYearlyReport(false);
      }
    };

    fetchYearlyReport();
    return () => {
      active = false;
    };
  }, [selectedEmp?._id, reportMode, year]);

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.department?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleMonthChange = (e) => {
    setCurrentDate(new Date(year, parseInt(e.target.value, 10), 1));
  };

  const handleYearChange = (e) => {
    if (reportMode === "yearly") {
      setLoadingYearlyReport(Boolean(selectedEmp?._id));
      setYearlyData(null);
      setYearlyReportError("");
    }
    setCurrentDate(new Date(parseInt(e.target.value, 10), month, 1));
  };

  const handleSelectEmployee = (employee) => {
    setSelectedEmp(employee);
    setIsDropdownOpen(false);
    if (reportMode === "yearly") {
      setLoadingYearlyReport(true);
      setYearlyData(null);
      setYearlyReportError("");
    }
  };

  const handleReportModeChange = (mode) => {
    setReportMode(mode);
    if (mode === "yearly") {
      setLoadingYearlyReport(Boolean(selectedEmp?._id));
      setYearlyData(null);
      setYearlyReportError("");
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "Present":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Absent":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "Leave":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Half Day":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "Weekend":
        return "bg-slate-100 text-slate-500 border-slate-200";
      case "Upcoming":
        return "bg-slate-50 text-slate-400 border-slate-200";
      default:
        return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="lg:hidden p-4 bg-white border-b border-slate-200 flex items-center justify-between sticky top-0 z-30">
          <button
            onClick={handleToggleSidebar}
            className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-800">HRMS Portal</span>
          <div className="w-5" />
        </div>

        <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">
                HRMS Attendance & Payroll Dashboard
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Monthly employee attendance tracking, punch logs, and automated
                payroll calculation
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1">
                {["monthly", "yearly"].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleReportModeChange(mode)}
                    className={`rounded-lg px-3 py-2 text-xs font-bold capitalize transition ${
                      reportMode === mode
                        ? "bg-white text-sky-700 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  disabled={loadingEmployees || employees.length === 0}
                  className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 transition-all cursor-pointer shadow-2xs disabled:opacity-60"
                >
                  {loadingEmployees ? (
                    <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
                  ) : (
                    <>
                      <div className="h-6 w-6 rounded-lg bg-sky-500 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                        {selectedEmp?.avatar || "EM"}
                      </div>
                      <div className="text-left">
                        <p className="leading-tight">
                          {selectedEmp?.name || "Select Employee"}
                        </p>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {selectedEmp?.id || ""}
                        </span>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-400 transition-transform ${
                          isDropdownOpen ? "rotate-180" : ""
                        }`}
                      />
                    </>
                  )}
                </button>

                {isDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 p-2 space-y-2">
                    <div className="relative p-1">
                      <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search employee by name, ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-slate-50 text-xs text-slate-800 pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-sky-500 placeholder:text-slate-400"
                        autoFocus
                      />
                    </div>
                    <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                      {filteredEmployees.map((emp) => {
                        const isSelected = selectedEmp?._id === emp._id;
                        return (
                          <button
                            key={emp._id}
                                          onClick={() => handleSelectEmployee(emp)}
                            className={`w-full text-left p-2 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-sky-50 text-sky-900 border border-sky-100"
                                : "hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            <div
                              className={`h-7 w-7 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                isSelected
                                  ? "bg-sky-500 text-white"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {emp.avatar}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="text-xs font-bold truncate">
                                  {emp.name}
                                </p>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {emp.id}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500 truncate">
                                {emp.role}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 bg-slate-100/80 p-1.5 rounded-xl border border-slate-200">
                {reportMode === "monthly" && (
                  <>
                    <button
                      onClick={handlePrevMonth}
                      className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <select
                      value={month}
                      onChange={handleMonthChange}
                      className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-hidden cursor-pointer px-1"
                    >
                      {MONTHS.map((m, idx) => (
                        <option key={m} value={idx}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </>
                )}
                <select
                  value={year}
                  onChange={handleYearChange}
                  className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-hidden cursor-pointer px-1"
                >
                  {[2024, 2025, 2026, 2027].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                {reportMode === "monthly" && (
                  <button
                    onClick={handleNextMonth}
                    className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {employeesError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
            >
              {employeesError}
            </p>
          )}

          {reportMode === "monthly" ? (
            <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-emerald-600 rounded-2xl p-5 text-white shadow-md shadow-emerald-600/15 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-emerald-100">
                  Total Earned Salary
                </span>
                <div className="p-2 rounded-xl bg-white/10 text-white">
                  <IndianRupee className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4">
                <p className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  ₹{salaryData.totalEarnedSalary.toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-emerald-100 mt-1 flex items-center gap-1">
                  <span>Payable Days: {salaryData.payableDays}</span>
                  <span>&bull;</span>
                  <span>Base: ₹{salaryData.base.toLocaleString("en-IN")}</span>
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Daily Wage Rate
                </span>
                <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
                  <Wallet className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <p className="text-2xl font-bold text-slate-800">
                  ₹{salaryData.perDayRate.toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Calculated across {metaData.daysInMonth} calendar days
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Attendance Summary
                </span>
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <p className="text-2xl font-bold text-emerald-600">
                  {summaryData.present} Days Present
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Half Days: {summaryData.halfDay} &bull; Weekends:{" "}
                  {summaryData.weekends}
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Salary Deductions
                </span>
                <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                  <XCircle className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <p className="text-2xl font-bold text-rose-600">
                  -₹{salaryData.deduction.toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {summaryData.absent} Absent Days &bull; {summaryData.leaves}{" "}
                  Leaves
                </p>
                {typeof summaryData.sundayDeductionTriggered === "boolean" && (
                  <p className="mt-1 text-[11px] font-medium text-slate-500">
                    {summaryData.sundayDeductionTriggered
                      ? `Sunday penalty: ₹${Number(
                          salaryData.sundayDeduction || 0,
                        ).toLocaleString("en-IN")} · ${
                          summaryData.sundayDeductionDays ?? 0
                        } day(s)`
                      : "Sunday penalty not triggered"}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4 relative min-h-[460px]">
            {correctionNotice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                {correctionNotice}
              </div>
            )}

            {loadingReport && (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-2xs flex items-center justify-center z-20 rounded-2xl">
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-sky-500" />
                  <span className="text-xs font-semibold text-slate-500">
                    Loading attendance records...
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-sky-500 text-white font-bold text-sm flex items-center justify-center shadow-xs">
                  {selectedEmp?.avatar || "EM"}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 leading-none">
                    {selectedEmp?.name || "No Employee Selected"}
                  </h3>
                  <span className="text-xs text-slate-500">
                    {selectedEmp?.role || "-"} &bull;{" "}
                    {selectedEmp?.department || "-"} &bull; Base Salary: ₹
                    {(
                      selectedEmp?.baseSalary ||
                      salaryData.base ||
                      0
                    ).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  P: Present
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                  A: Absent
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                  L: Leave
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                  HD: Half Day
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (dayName, idx) => (
                  <div
                    key={dayName}
                    className={`text-[11px] font-bold py-1.5 rounded-lg ${
                      idx === 0
                        ? "text-rose-500 bg-rose-50/50"
                        : "text-slate-500 bg-slate-50"
                    }`}
                  >
                    {dayName}
                  </div>
                ),
              )}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: metaData.firstDayIndex }).map((_, idx) => (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[96px] rounded-xl bg-slate-50/40 border border-dashed border-slate-200/60"
                />
              ))}

              {Array.from({ length: metaData.daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const record = calendarData[dayNum] || {
                  status: "Upcoming",
                  hours: "-",
                  inTime: "-",
                  outTime: "-",
                };
                const isSunday = (metaData.firstDayIndex + idx) % 7 === 0;

                return (
                  <button
                    type="button"
                    key={`day-${dayNum}`}
                    onClick={() => handleOpenCorrection(dayNum)}
                    disabled={!selectedEmp?._id}
                    title={`Click to correct ${selectedEmp?.name || "employee"}'s attendance for ${dayNum} ${MONTHS[month]} ${year}`}
                    className={`min-h-[96px] p-2 rounded-xl border flex flex-col justify-between transition-all ${
                      isSunday
                        ? "bg-slate-50/70 border-slate-200"
                        : "bg-white border-slate-200/80 hover:border-sky-300 hover:shadow-xs"
                    } w-full text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-400 disabled:cursor-not-allowed disabled:opacity-60 ${
                      !isSunday ? "hover:bg-sky-50/30" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold ${
                          isSunday ? "text-slate-400" : "text-slate-700"
                        }`}
                      >
                        {dayNum}
                      </span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border ${getStatusBadge(
                          record.status,
                        )}`}
                      >
                        {record.status === "Half Day" ? "HD" : record.status}
                      </span>
                    </div>

                    <div className="my-1 space-y-1">
                      <div className="flex items-center gap-1 text-[10px] text-emerald-700 font-medium">
                        <LogIn className="h-3 w-3 shrink-0 text-emerald-600" />
                        <span className="truncate">
                          In:{" "}
                          {record.inTime && record.inTime !== "-"
                            ? record.inTime
                            : "--:--"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-rose-700 font-medium">
                        <LogOut className="h-3 w-3 shrink-0 text-rose-600" />
                        <span className="truncate">
                          Out:{" "}
                          {record.outTime && record.outTime !== "-"
                            ? record.outTime
                            : "--:--"}
                        </span>
                      </div>
                    </div>

                    <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-500 font-mono">
                      <span className="flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5 text-slate-400" />
                        {record.hours && record.hours !== "-"
                          ? record.hours
                          : "0h"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
              <div className="flex items-center gap-4">
                <span>
                  Working Days:{" "}
                  <strong className="text-slate-700">
                    {summaryData.workingDays}
                  </strong>
                </span>
                <span>
                  Weekends:{" "}
                  <strong className="text-slate-700">
                    {summaryData.weekends}
                  </strong>
                </span>
                <span>
                  Total Days:{" "}
                  <strong className="text-slate-700">
                    {metaData.daysInMonth}
                  </strong>
                </span>
              </div>
              <div className="font-semibold text-slate-700">
                {MONTHS[month]} {year} &bull; {selectedEmp?.name || "-"} (
                {selectedEmp?.id || "-"})
              </div>
            </div>
          </div>
              </>
            ) : (
              <section className="space-y-5">
                {loadingYearlyReport ? (
                  <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-16 text-xs text-slate-400">
                    <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
                    Loading yearly report...
                  </div>
                ) : yearlyData ? (
                  <>
                    <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                          <BarChart3 className="h-5 w-5" />
                        </div>
                        <div>
                          <h2 className="text-sm font-bold text-slate-800">
                            Yearly Report · {yearlyData.year || year}
                          </h2>
                          <p className="text-xs text-slate-500">
                            {yearlyData.employee?.name || selectedEmp?.name} ·{" "}
                            {yearlyData.employee?.department ||
                              selectedEmp?.department ||
                              "Employee"}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500">
                        Annual attendance, leave, and salary summary
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {[
                        {
                          label: "Total Year Salary",
                          value: `₹${Number(
                            yearlyData.yearSummary?.totalYearSalary || 0,
                          ).toLocaleString("en-IN")}`,
                          style: "bg-emerald-50 text-emerald-700",
                        },
                        {
                          label: "Present Days",
                          value: yearlyData.yearSummary?.totalYearPresent || 0,
                          style: "bg-sky-50 text-sky-700",
                        },
                        {
                          label: "Absent Days",
                          value: yearlyData.yearSummary?.totalYearAbsent || 0,
                          style: "bg-rose-50 text-rose-700",
                        },
                        {
                          label: "Half Days",
                          value: yearlyData.yearSummary?.totalYearHalfDays || 0,
                          style: "bg-indigo-50 text-indigo-700",
                        },
                        {
                          label: "Leave Days",
                          value: yearlyData.yearSummary?.totalYearLeaves || 0,
                          style: "bg-amber-50 text-amber-700",
                        },
                        {
                          label: "Paid Casual Leave Days",
                          value:
                            yearlyData.yearSummary
                              ?.totalYearPaidCasualLeaveDays || 0,
                          style: "bg-teal-50 text-teal-700",
                        },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
                        >
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            {item.label}
                          </p>
                          <p
                            className={`mt-3 inline-flex rounded-xl px-3 py-1.5 text-xl font-bold ${item.style}`}
                          >
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                      <div className="mb-4">
                        <h3 className="text-sm font-bold text-slate-800">
                          Month-wise Breakdown
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Monthly attendance, leave quota, payable days, and
                          salary.
                        </p>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[1050px] border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-400">
                              <th className="px-3 py-3">Month</th>
                              <th className="px-3 py-3">Present</th>
                              <th className="px-3 py-3">Absent</th>
                              <th className="px-3 py-3">Half day</th>
                              <th className="px-3 py-3">Leaves</th>
                              <th className="px-3 py-3">Paid CL</th>
                              <th className="px-3 py-3">Unpaid leave</th>
                              <th className="px-3 py-3">Weekends</th>
                              <th className="px-3 py-3">Payable days</th>
                              <th className="px-3 py-3">Earned salary</th>
                              <th className="px-3 py-3">Deduction</th>
                              <th className="px-3 py-3">CL used / left</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(yearlyData.months || []).map((monthReport) => (
                              <tr
                                key={`${monthReport.monthIndex}-${monthReport.month}`}
                                className="text-slate-600"
                              >
                                <th className="whitespace-nowrap px-3 py-3 font-semibold text-slate-800">
                                  {monthReport.month}
                                </th>
                                <td className="px-3 py-3">
                                  {monthReport.present ?? 0}
                                </td>
                                <td className="px-3 py-3">
                                  {monthReport.absent ?? 0}
                                </td>
                                <td className="px-3 py-3">
                                  {monthReport.halfDay ?? 0}
                                </td>
                                <td className="px-3 py-3">
                                  {monthReport.leaves ?? 0}
                                </td>
                                <td className="px-3 py-3">
                                  {monthReport.paidCasualLeaveDays ?? 0}
                                </td>
                                <td className="px-3 py-3">
                                  {monthReport.unpaidLeaveDays ?? 0}
                                </td>
                                <td className="px-3 py-3">
                                  {monthReport.weekends ?? 0}
                                </td>
                                <td className="px-3 py-3">
                                  {monthReport.payableDays ?? 0}
                                </td>
                                <td className="whitespace-nowrap px-3 py-3 font-semibold text-emerald-700">
                                  ₹
                                  {Number(
                                    monthReport.earnedSalary || 0,
                                  ).toLocaleString("en-IN")}
                                </td>
                                <td className="whitespace-nowrap px-3 py-3 font-semibold text-rose-600">
                                  ₹
                                  {Number(monthReport.deduction || 0).toLocaleString(
                                    "en-IN",
                                  )}
                                </td>
                                <td className="whitespace-nowrap px-3 py-3">
                                  {monthReport.leaveQuota?.casualLeaveUsed ?? 0} /{" "}
                                  {monthReport.leaveQuota
                                    ?.casualLeaveRemaining ?? 0}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {!yearlyData.months?.length && (
                        <p className="py-8 text-center text-xs text-slate-400">
                          No monthly records found for this year.
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-xs text-slate-500">
                    {yearlyReportError || "No yearly report available."}
                  </div>
                )}
              </section>
            )}
          </div>
      </main>
      {correctionDay !== null && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="attendance-correction-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2
                  id="attendance-correction-title"
                  className="text-base font-bold text-slate-900"
                >
                  Correct Attendance
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedEmp?.name} · {correctionDay} {MONTHS[month]} {year}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCorrectionDay(null);
                  setCorrectionError("");
                }}
                aria-label="Close attendance correction"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loadingCorrection ? (
              <div className="flex flex-col items-center gap-2 px-5 py-12 text-sm text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
                Loading attendance for this date...
              </div>
            ) : (
              <form onSubmit={handleSaveCorrection} className="space-y-5 p-5">
                {correctionError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
                  >
                    {correctionError}
                  </div>
                )}

                {correctionRecord && (
                  <>
                    <p className="rounded-xl bg-sky-50 px-3 py-2.5 text-xs text-sky-800">
                      Set the times for this date. Leaving punch-out blank
                      clears the punch-out time.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="space-y-1.5">
                        <span className="block text-xs font-semibold text-slate-700">
                          Punch-in time
                        </span>
                        <input
                          type="time"
                          required
                          value={correctionForm.punchInTime}
                          onChange={(event) =>
                            setCorrectionForm((current) => ({
                              ...current,
                              punchInTime: event.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        />
                      </label>
                      <label className="space-y-1.5">
                        <span className="block text-xs font-semibold text-slate-700">
                          Punch-out time
                        </span>
                        <input
                          type="time"
                          value={correctionForm.punchOutTime}
                          onChange={(event) =>
                            setCorrectionForm((current) => ({
                              ...current,
                              punchOutTime: event.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        />
                      </label>
                    </div>
                  </>
                )}

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setCorrectionDay(null);
                      setCorrectionError("");
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  {correctionRecord && (
                    <button
                      type="submit"
                      disabled={savingCorrection || !correctionForm.punchInTime}
                      className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingCorrection ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      Save correction
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default Hrms;
