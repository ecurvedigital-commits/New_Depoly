import { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  Loader2,
  Users,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  getTrainerEmployeeProjectUploadProductivity,
  getTrainerProjectUploadProductivityEmployees,
} from "../../service/api/trainerService";
import ProjectOnboardingDashboardSummary from "../../components/ProjectOnboardingSummary";
import AbsentTodaySummary from "../../components/AbsentTodaySummary";
import TrainerAttendancePunch from "../../components/TrainerAttendancePunch";

const getEmployeeRows = (response) =>
  [
    response?.employees,
    response?.data?.employees,
    response?.data,
  ].find(Array.isArray) || [];

const getMetricsSource = (response) =>
  response?.productivity ||
  response?.metrics ||
  response?.stats ||
  response?.data?.productivity ||
  response?.data?.metrics ||
  response?.data?.stats ||
  response?.data ||
  response;

const getPeriodMetrics = (response, period) => {
  const metrics = getMetricsSource(response);
  const aliases = {
    daily: [
      "daily",
      "dailyMetrics",
      "dailyProductivity",
      "dailyUploads",
      "dailyUploadCount",
      "today",
      "todayMetrics",
    ],
    weekly: [
      "weekly",
      "weeklyMetrics",
      "weeklyProductivity",
      "weeklyUploads",
      "weeklyUploadCount",
      "thisWeek",
      "thisWeekMetrics",
    ],
    monthly: [
      "monthly",
      "monthlyMetrics",
      "monthlyProductivity",
      "monthlyUploads",
      "monthlyUploadCount",
      "thisMonth",
      "thisMonthMetrics",
    ],
  };
  const keys = aliases[period] || [period];
  return keys
    .map((key) => metrics?.[key] ?? response?.[key])
    .find((value) => value != null);
};

const toMetricNumber = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};

const formatMetricLabel = (label) =>
  String(label)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/^./, (character) => character.toUpperCase());

const getMetricDetails = (metrics, prefix = "") => {
  const directValue = toMetricNumber(metrics);
  if (directValue != null) {
    return [[prefix || "Productivity", directValue]];
  }
  if (typeof metrics === "string") {
    return [[prefix || "Details", metrics]];
  }
  if (typeof metrics === "boolean") {
    return [[prefix || "Status", metrics ? "Yes" : "No"]];
  }
  if (Array.isArray(metrics)) {
    return [[prefix || "Items", metrics.length]];
  }
  if (!metrics || typeof metrics !== "object") return [];

  return Object.entries(metrics).flatMap(([key, value]) => {
    if (value == null) return [];
    const label = prefix
      ? `${prefix} ${formatMetricLabel(key)}`
      : formatMetricLabel(key);
    if (typeof value === "object") return getMetricDetails(value, label);
    return [[label, value]];
  });
};

const getUploadCount = (metrics) => {
  const directCount = toMetricNumber(metrics);
  if (directCount != null) return directCount;
  if (Array.isArray(metrics)) return metrics.length;
  if (!metrics || typeof metrics !== "object") return null;

  const entries = Object.entries(metrics);
  if (entries.length === 0) return 0;
  const preferred = entries.find(([key, value]) =>
    /upload|task|submission|count|total/i.test(key) &&
    (toMetricNumber(value) != null || Array.isArray(value)),
  );
  if (preferred) {
    return toMetricNumber(preferred[1]) ?? preferred[1].length;
  }

  for (const [, value] of entries) {
    const nestedCount = getUploadCount(value);
    if (nestedCount != null) return nestedCount;
  }
  return null;
};

const productivityPeriods = [
  { key: "daily", label: "Daily", color: "#0ea5e9" },
  { key: "weekly", label: "Weekly", color: "#8b5cf6" },
  { key: "monthly", label: "Monthly", color: "#10b981" },
];

const TlDashboard = () => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [productivity, setProductivity] = useState(null);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingProductivity, setLoadingProductivity] = useState(true);
  const [employeeError, setEmployeeError] = useState("");
  const [productivityError, setProductivityError] = useState("");

  useEffect(() => {
    let active = true;

    const loadEmployees = async () => {
      try {
        const response = await getTrainerProjectUploadProductivityEmployees();
        if (response?.success === false) {
          throw new Error(
            response.message || "Failed to load active employees.",
          );
        }
        if (!active) return;

        const employeeRows = getEmployeeRows(response);
        setEmployees(employeeRows);
        setSelectedEmployeeId(
          (employeeRows[0]?._id || employeeRows[0]?.id || "").toString(),
        );
        if (employeeRows.length === 0) setLoadingProductivity(false);
      } catch (error) {
        if (active) {
          setEmployeeError(
            error.response?.data?.message ||
              error.message ||
            "Failed to load active employees.",
          );
          setLoadingProductivity(false);
        }
      } finally {
        if (active) setLoadingEmployees(false);
      }
    };

    loadEmployees();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedEmployeeId) return undefined;

    let active = true;
    const loadProductivity = async () => {
      try {
        const response =
          await getTrainerEmployeeProjectUploadProductivity(
            selectedEmployeeId,
          );
        if (response?.success === false) {
          throw new Error(
            response.message || "Failed to load employee productivity.",
          );
        }
        if (active) setProductivity(response);
      } catch (error) {
        if (active) {
          setProductivity(null);
          setProductivityError(
            error.response?.data?.message ||
              error.message ||
              "Failed to load employee productivity.",
          );
        }
      } finally {
        if (active) setLoadingProductivity(false);
      }
    };

    loadProductivity();
    return () => {
      active = false;
    };
  }, [selectedEmployeeId]);

  const selectedEmployee = employees.find(
    (employee) =>
      (employee._id || employee.id || "").toString() === selectedEmployeeId,
  );
  const resultEmployee =
    productivity?.employee ||
    productivity?.data?.employee ||
    selectedEmployee;
  const periodValues = productivityPeriods.map((period) => ({
    ...period,
    metrics: getPeriodMetrics(productivity, period.key),
    value: getUploadCount(getPeriodMetrics(productivity, period.key)),
  }));
  const hasChartData = periodValues.some((period) => period.value != null);
  const chartTop = 28;
  const chartBase = 210;
  const chartHeight = chartBase - chartTop;
  const numericValues = periodValues.map((period) => period.value ?? 0);
  const maxValue = Math.max(0, ...numericValues);
  const minValue = Math.min(0, ...numericValues);
  const chartRange = maxValue - minValue || 1;
  const getChartY = (value) =>
    maxValue === minValue
      ? chartBase
      : chartTop + ((maxValue - value) / chartRange) * chartHeight;
  const zeroY = getChartY(0);
  const chartTicks = Array.from(
    new Set([maxValue, (maxValue + minValue) / 2, minValue]),
  );

  return (
    <div className="flex min-h-screen bg-white">
      <Sidebar role="trainer" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Trainer Dashboard" role="trainer" />
        <main className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
          <TrainerAttendancePunch />
          <AbsentTodaySummary />
          <ProjectOnboardingDashboardSummary role="trainer" />
          <section className="space-y-5 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 sm:text-xl">
                  <Activity className="h-5 w-5 text-emerald-600" />
                  Project Upload Productivity
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Daily, weekly, and monthly upload activity for all active
                  employees.
                </p>
              </div>

              <label className="w-full space-y-1.5 text-xs font-bold text-slate-700 sm:max-w-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-emerald-600" />
                  Employee
                </span>
                <select
                  value={selectedEmployeeId}
                  onChange={(event) => {
                    setSelectedEmployeeId(event.target.value);
                    setProductivity(null);
                    setProductivityError("");
                    setLoadingProductivity(Boolean(event.target.value));
                  }}
                  disabled={loadingEmployees || employees.length === 0}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium outline-none focus:border-emerald-500 disabled:opacity-60"
                >
                  <option value="">
                    {loadingEmployees
                      ? "Loading employees..."
                      : "Select active employee"}
                  </option>
                  {employees.map((employee) => (
                    <option
                      key={employee._id || employee.id}
                      value={employee._id || employee.id}
                    >
                      {employee.name || employee.email}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {employeeError ? (
              <p className="flex items-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 p-4 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {employeeError}
              </p>
            ) : loadingEmployees ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-slate-50 py-12 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading project employees...
              </div>
            ) : employees.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 py-12 text-center text-xs text-slate-400">
                No active employees found.
              </p>
            ) : loadingProductivity ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-slate-50 py-12 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading productivity...
              </div>
            ) : productivityError ? (
              <p className="flex items-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 p-4 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {productivityError}
              </p>
            ) : productivity && hasChartData ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-emerald-50 px-4 py-3">
                  <div className="text-sm font-bold text-emerald-900">
                    {resultEmployee?.name ||
                      resultEmployee?.email ||
                      "Selected employee"}
                  </div>
                  {resultEmployee?.designation && (
                    <span className="text-xs text-emerald-700">
                      {resultEmployee.designation}
                    </span>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-100 bg-gradient-to-b from-slate-50 to-white p-3 sm:p-5">
                  <div className="mb-2 flex items-center justify-between px-2">
                    <h3 className="text-sm font-bold text-slate-800">
                      Uploads by period
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      Daily · Weekly · Monthly
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 720 270"
                    role="img"
                    aria-label="Daily, weekly, and monthly project uploads"
                    className="h-auto w-full"
                  >
                    {chartTicks.map((tick) => {
                      const y = getChartY(tick);
                      return (
                        <g key={tick}>
                          <line
                            x1="70"
                            x2="690"
                            y1={y}
                            y2={y}
                            stroke="#e2e8f0"
                            strokeDasharray={tick === 0 ? "0" : "4 5"}
                          />
                          <text
                            x="58"
                            y={y + 4}
                            textAnchor="end"
                            fontSize="11"
                            fill="#94a3b8"
                          >
                            {Number.isInteger(tick)
                              ? tick
                              : tick.toFixed(1)}
                          </text>
                        </g>
                      );
                    })}
                    {periodValues.map((period, index) => {
                      const value = period.value ?? 0;
                      const valueY = getChartY(value);
                      const barY = Math.min(zeroY, valueY);
                      const barHeight = Math.max(3, Math.abs(zeroY - valueY));
                      const x = 155 + index * 205;
                      const color = value < 0 ? "#ef4444" : period.color;
                      const labelY =
                        value < 0
                          ? Math.min(chartBase + 16, barY + barHeight + 16)
                          : Math.max(18, barY - 10);
                      return (
                        <g key={period.key}>
                          <rect
                            x={x}
                            y={barY}
                            width="76"
                            height={barHeight}
                            rx="12"
                            fill={color}
                            opacity={period.value == null ? 0.2 : 0.88}
                          />
                          <text
                            x={x + 38}
                            y={labelY}
                            textAnchor="middle"
                            fontSize="13"
                            fontWeight="700"
                            fill={value < 0 ? "#dc2626" : "#334155"}
                          >
                            {period.value ?? "—"}
                          </text>
                          <text
                            x={x + 38}
                            y="242"
                            textAnchor="middle"
                            fontSize="12"
                            fontWeight="600"
                            fill="#64748b"
                          >
                            {period.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
                <p className="rounded-2xl bg-slate-50 px-4 py-3 text-center text-xs font-semibold text-slate-600">
                  {periodValues
                    .map(
                      (period) =>
                        `${period.label}: ${period.value ?? "N/A"} uploads`,
                    )
                    .join("  ·  ")}
                </p>
                <div className="grid gap-3 md:grid-cols-3">
                  {periodValues.map((period) => {
                    const details = getMetricDetails(period.metrics);
                    return (
                      <article
                        key={`${period.key}-details`}
                        className="rounded-2xl border border-slate-100 bg-white p-4"
                      >
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-slate-700">
                            {period.label} details
                          </h4>
                          <span
                            className={`rounded-lg px-2 py-1 text-xs font-extrabold ${
                              period.value != null && period.value < 0
                                ? "bg-rose-50 text-rose-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {period.value ?? "—"} uploads
                          </span>
                        </div>
                        {details.length === 0 ? (
                          <p className="text-[11px] text-slate-400">
                            No additional details returned.
                          </p>
                        ) : (
                          <dl className="space-y-2">
                            {details.map(([label, value], detailIndex) => {
                              const numericValue = toMetricNumber(value);
                              return (
                                <div
                                  key={`${label}-${detailIndex}`}
                                  className="flex items-start justify-between gap-3 text-[11px]"
                                >
                                  <dt className="text-slate-500">{label}</dt>
                                  <dd
                                    className={`text-right font-bold ${
                                      numericValue != null && numericValue < 0
                                        ? "text-rose-600"
                                        : "text-slate-800"
                                    }`}
                                  >
                                    {String(value)}
                                  </dd>
                                </div>
                              );
                            })}
                          </dl>
                        )}
                      </article>
                    );
                  })}
                </div>
              </>
            ) : productivityError ? (
              <p className="flex items-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 p-4 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {productivityError}
              </p>
            ) : (
              <p className="rounded-2xl bg-slate-50 py-12 text-center text-xs text-slate-400">
                No productivity metrics are available for this employee.
              </p>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};

export default TlDashboard;
