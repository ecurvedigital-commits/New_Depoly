import { useEffect, useState } from "react";
import { Activity, AlertCircle, Loader2, Users } from "lucide-react";
import {
  getAdminEmployeeProjectUploadProductivity,
  getAdminProjectUploadProductivityEmployees,
} from "../../service/api/dashboard";

const periods = [
  { key: "daily", label: "Daily", color: "#0ea5e9" },
  { key: "weekly", label: "Weekly", color: "#8b5cf6" },
  { key: "monthly", label: "Monthly", color: "#10b981" },
];

const getEmployeeRows = (response) => {
  const rows = [
    response?.employees,
    response?.data?.employees,
    response?.data?.users,
    response?.data,
  ].find(Array.isArray);
  const employees = new Map();

  (rows || []).forEach((row) => {
    const employee = row?.employee || row?.user || row;
    const id = employee?._id || employee?.id;
    if (!id || String(employee?.role || "").toLowerCase() === "admin") return;
    employees.set(String(id), { ...employee, _id: employee._id || employee.id });
  });

  return Array.from(employees.values());
};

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
  const metrics = getMetricsSource(response);
  return aliases[period]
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

const getPeriodScore = (metrics) =>
  toMetricNumber(metrics?.score) ??
  toMetricNumber(metrics?.productivityPercent) ??
  toMetricNumber(metrics?.uploadCount) ??
  toMetricNumber(metrics?.uploads);

const formatStatus = (status) =>
  String(status || "Not available")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const MetricRow = ({ label, value }) =>
  value == null ? null : (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-2 last:border-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-right text-xs font-semibold text-slate-800">
        {String(value)}
      </dd>
    </div>
  );

const AdminProjectUploadProductivity = () => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [productivity, setProductivity] = useState(null);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingProductivity, setLoadingProductivity] = useState(false);
  const [employeeError, setEmployeeError] = useState("");
  const [productivityError, setProductivityError] = useState("");

  useEffect(() => {
    let active = true;

    const loadEmployees = async () => {
      try {
        const response = await getAdminProjectUploadProductivityEmployees();
        if (response?.success === false) {
          throw new Error(response.message || "Unable to load employees.");
        }
        if (!active) return;

        const employeeRows = getEmployeeRows(response);
        setEmployees(employeeRows);
        setSelectedEmployeeId("");
      } catch (error) {
        if (active) {
          setEmployeeError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load employees.",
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
        const response = await getAdminEmployeeProjectUploadProductivity(
          selectedEmployeeId,
        );
        if (response?.success === false) {
          throw new Error(
            response.message || "Unable to load employee productivity.",
          );
        }
        if (active) setProductivity(response);
      } catch (error) {
        if (active) {
          setProductivity(null);
          setProductivityError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load employee productivity.",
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
      String(employee._id || employee.id || "") === selectedEmployeeId,
  );
  const resultEmployee =
    productivity?.employee ||
    productivity?.data?.employee ||
    selectedEmployee;
  const reportData = productivity?.data || productivity;
  const targetTasksPerProjectPerDay =
    reportData?.targetTasksPerProjectPerDay;
  const periodValues = periods.map((period) => {
    const metrics = getPeriodMetrics(productivity, period.key);
    return { ...period, metrics, value: getPeriodScore(metrics) };
  });
  const hasMetrics = periodValues.some((period) => period.value != null);
  const chartTop = 24;
  const chartBase = 190;
  const chartHeight = chartBase - chartTop;
  const values = periodValues.map((period) => period.value ?? 0);
  const maxValue = Math.max(0, ...values);
  const minValue = Math.min(0, ...values);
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
    <section className="space-y-5 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 sm:text-xl">
            <Activity className="h-5 w-5 text-sky-600" />
            Project Upload Productivity
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Daily, weekly, and monthly upload activity across employees.
          </p>
        </div>

        <label className="w-full space-y-1.5 text-xs font-bold text-slate-700 sm:max-w-sm">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-sky-600" />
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
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium outline-none focus:border-sky-500 disabled:opacity-60"
          >
            <option value="">
              {loadingEmployees ? "Loading employees..." : "Select employee"}
            </option>
            {employees.map((employee) => (
              <option key={employee._id || employee.id} value={employee._id || employee.id}>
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
          Loading employees...
        </div>
      ) : employees.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 py-12 text-center text-xs text-slate-400">
          No employee accounts found.
        </p>
      ) : !selectedEmployeeId ? (
        <div
          aria-live="polite"
          className="flex min-h-[280px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-indigo-50 px-5 py-10 text-center"
        >
          <div className="relative mb-5 flex h-24 w-24 items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-sky-300/30 motion-reduce:animate-none animate-ping" />
            <div className="absolute inset-2 rounded-full border border-sky-300/60 motion-reduce:animate-none animate-pulse" />
            <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/25">
              <Activity className="h-7 w-7 motion-reduce:animate-none animate-pulse" />
            </div>
          </div>
          <h3 className="text-base font-bold text-slate-800">
            Productivity insights are ready
          </h3>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-500">
            Select an employee above to explore their daily, weekly, and
            monthly productivity.
          </p>
          <div className="mt-5 flex items-center gap-2" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-sky-500 motion-reduce:animate-none animate-bounce" />
            <span className="h-2 w-2 rounded-full bg-indigo-500 motion-reduce:animate-none animate-bounce [animation-delay:150ms]" />
            <span className="h-2 w-2 rounded-full bg-emerald-500 motion-reduce:animate-none animate-bounce [animation-delay:300ms]" />
          </div>
        </div>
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
      ) : productivity && hasMetrics ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sky-50 px-4 py-3">
            <div className="text-sm font-bold text-sky-950">
              {resultEmployee?.name ||
                resultEmployee?.email ||
                "Selected employee"}
            </div>
            {resultEmployee?.designation && (
              <span className="text-xs text-sky-700">
                {resultEmployee.designation}
              </span>
            )}
            {resultEmployee?.department && (
              <span className="text-xs text-slate-500">
                {resultEmployee.department}
              </span>
            )}
            {targetTasksPerProjectPerDay != null && (
              <span className="text-xs font-medium text-slate-600">
                Target: {targetTasksPerProjectPerDay} tasks / project / day
              </span>
            )}
          </div>

          <div className="rounded-2xl border border-slate-100 bg-gradient-to-b from-slate-50 to-white p-3 sm:p-5">
            <div className="mb-2 flex items-center justify-between px-2">
              <h3 className="text-sm font-bold text-slate-800">
                Productivity score
              </h3>
              <span className="text-[11px] text-slate-400">
                Daily · Weekly · Monthly score
              </span>
            </div>
            <svg
              viewBox="0 0 720 240"
              role="img"
              aria-label="Daily, weekly, and monthly productivity score"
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
                      {Number.isInteger(tick) ? tick : tick.toFixed(1)}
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
                      y="224"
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
                (period) => `${period.label} score: ${period.value ?? "N/A"}`,
              )
              .join("  ·  ")}
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            {periodValues.map((period) => {
              const metrics = period.metrics || {};
              const isDaily = period.key === "daily";
              const breakdown = Array.isArray(metrics.dailyBreakdown)
                ? metrics.dailyBreakdown
                : [];
              const projects = Array.isArray(metrics.projects)
                ? metrics.projects
                : [];

              return (
                <article
                  key={`${period.key}-summary`}
                  className="rounded-2xl border border-slate-100 bg-white p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-800">
                      {period.label} summary
                    </h4>
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                        period.value != null && period.value < 0
                          ? "bg-rose-50 text-rose-700"
                          : "bg-sky-50 text-sky-700"
                      }`}
                    >
                      Score: {period.value ?? "N/A"}
                    </span>
                  </div>

                  <dl>
                    {isDaily ? (
                      <>
                        <MetricRow label="Date" value={metrics.date} />
                        <MetricRow
                          label="Status"
                          value={
                            metrics.status
                              ? formatStatus(metrics.status)
                              : null
                          }
                        />
                        <MetricRow
                          label="Assigned projects"
                          value={metrics.assignedProjects}
                        />
                        <MetricRow
                          label="Target status"
                          value={
                            metrics.targetMet == null
                              ? "Not applicable"
                              : metrics.targetMet
                                ? "Met"
                                : "Missed"
                          }
                        />
                        <MetricRow
                          label="Projects met target"
                          value={metrics.metProjects}
                        />
                        <MetricRow
                          label="Projects missed target"
                          value={metrics.missedProjects}
                        />
                      </>
                    ) : (
                      <>
                        <MetricRow
                          label="Period"
                          value={
                            metrics.periodStart && metrics.periodEnd
                              ? `${metrics.periodStart} – ${metrics.periodEnd}`
                              : null
                          }
                        />
                        <MetricRow
                          label="Assigned days"
                          value={metrics.assignedDays}
                        />
                        <MetricRow
                          label="Target-met days"
                          value={metrics.targetMetDays}
                        />
                        <MetricRow
                          label="Target-missed days"
                          value={metrics.targetMissedDays}
                        />
                        <MetricRow
                          label="Productivity"
                          value={
                            metrics.productivityPercent == null
                              ? null
                              : `${metrics.productivityPercent}%`
                          }
                        />
                      </>
                    )}
                  </dl>

                  {isDaily ? (
                    <div className="mt-3 border-t border-slate-100 pt-3">
                      <h5 className="mb-2 text-xs font-bold text-slate-700">
                        Project breakdown
                      </h5>
                      {projects.length === 0 ? (
                        <p className="text-[11px] text-slate-500">
                          {metrics.status === "no_projects" ||
                          metrics.assignedProjects === 0
                            ? "No projects are assigned for this date."
                            : "No project breakdown available."}
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {projects.map((project, index) => {
                            const projectName =
                              project.projectName ||
                              project.clientProject?.projectName ||
                              project.name ||
                              project.title ||
                              `Project ${index + 1}`;
                            const targetTasks =
                              project.targetTasks ??
                              project.targetTasksPerDay ??
                              project.target;
                            const completedTasks =
                              project.completedTasks ??
                              project.uploadedTasks ??
                              project.taskCount ??
                              project.totalUploads;

                            return (
                              <li
                                key={`${projectName}-${index}`}
                                className="rounded-lg bg-slate-50 px-3 py-2"
                              >
                                <p className="text-xs font-semibold text-slate-800">
                                  {projectName}
                                </p>
                                <p className="mt-1 text-[11px] text-slate-500">
                                  {targetTasks != null
                                    ? `Target: ${targetTasks}`
                                    : "Target: —"}
                                  {completedTasks != null
                                    ? ` · Completed: ${completedTasks}`
                                    : ""}
                                  {project.targetMet != null
                                    ? ` · ${project.targetMet ? "Met" : "Missed"}`
                                    : ""}
                                </p>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 border-t border-slate-100 pt-3">
                      <h5 className="mb-2 text-xs font-bold text-slate-700">
                        Daily breakdown
                      </h5>
                      {breakdown.length === 0 ? (
                        <p className="text-[11px] text-slate-500">
                          {metrics.assignedDays === 0
                            ? "No project-assigned days in this period."
                            : "No daily breakdown returned."}
                        </p>
                      ) : (
                        <ul className="max-h-44 space-y-2 overflow-y-auto">
                          {breakdown.map((day, index) => (
                            <li
                              key={`${day.date || day.day || index}-${index}`}
                              className="rounded-lg bg-slate-50 px-3 py-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-slate-800">
                                  {day.date || day.day || `Day ${index + 1}`}
                                </span>
                                <span className="text-[11px] font-semibold text-sky-700">
                                  Score: {day.score ?? "—"}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-slate-500">
                                {day.assignedProjects != null
                                  ? `Projects: ${day.assignedProjects}`
                                  : ""}
                                {day.targetMetDays != null
                                  ? ` · Target met: ${day.targetMetDays}`
                                  : ""}
                                {day.targetMissedDays != null
                                  ? ` · Target missed: ${day.targetMissedDays}`
                                  : ""}
                                {day.status
                                  ? ` · ${formatStatus(day.status)}`
                                  : ""}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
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
  );
};

export default AdminProjectUploadProductivity;
