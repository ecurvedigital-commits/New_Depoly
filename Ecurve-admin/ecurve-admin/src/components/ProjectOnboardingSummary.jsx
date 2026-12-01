import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarRange,
  CheckCircle2,
  Loader2,
  Target,
  TrendingUp,
} from "lucide-react";
import { getProjectOnboardingSummary } from "../service/api/projectOnboarding";
import { normalizeProjectOnboardingSummary } from "../utils/projectOnboarding";

const getIndiaToday = () =>
  new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);

const formatStatus = (status) =>
  String(status || "Status unavailable")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export const ProjectOnboardingSummaryCard = ({
  summary,
  month,
  loading = false,
  error = "",
}) => {
  const monthLabel = month
    ? new Date(`${month}-01T00:00:00`).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : "Current month";
  const progress = Math.max(
    0,
    Math.min(100, Number(summary?.progressPercent || 0)),
  );
  const statusText = formatStatus(summary?.status);
  const targetMet =
    summary?.targetProjects != null &&
    summary?.achievedProjects != null &&
    summary.achievedProjects >= summary.targetProjects;

  return (
    <section className="overflow-hidden rounded-3xl border border-sky-100 bg-gradient-to-br from-white via-sky-50/60 to-indigo-50/70 shadow-sm">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-sky-100 p-2 text-sky-700">
              <CalendarRange className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Monthly Project Onboarding
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">{monthLabel}</p>
            </div>
          </div>
        </div>
        {summary && !loading && !error && (
          <span
            className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
              targetMet
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {targetMet ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <TrendingUp className="h-3.5 w-3.5" />
            )}
            {statusText}
          </span>
        )}
      </div>

      <div className="border-t border-sky-100/80 px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
        {loading ? (
          <div className="flex min-h-24 items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
            Loading monthly target...
          </div>
        ) : error ? (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </p>
        ) : summary ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Monthly target",
                  value: summary.targetProjects,
                  icon: Target,
                },
                {
                  label: "Achieved so far",
                  value: summary.achievedProjects,
                  icon: CheckCircle2,
                },
                {
                  label: "Remaining",
                  value: summary.remainingProjects,
                  icon: TrendingUp,
                },
                {
                  label: "Daily goal (26-day rule)",
                  value: summary.dailyGoal,
                  icon: CalendarRange,
                },
              ].map(({ label, value, icon: Icon }) => (
                <article
                  key={label}
                  className="flex items-center justify-between rounded-2xl border border-white bg-white/90 p-4 shadow-xs"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      {label}
                    </p>
                    <p className="mt-1 text-xl font-black text-slate-900">
                      {value == null ? "—" : value.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <Icon className="h-4 w-4 text-sky-600" />
                </article>
              ))}
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                <span>Monthly progress</span>
                <span>{progress.toFixed(1)}%</span>
              </div>
              <div
                className="h-2.5 overflow-hidden rounded-full bg-slate-200"
                role="progressbar"
                aria-label="Monthly project onboarding progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>
              {summary.achievedToday != null && (
                <p className="mt-2 text-[11px] text-slate-500">
                  Achieved today:{" "}
                  <strong className="text-slate-700">
                    {summary.achievedToday}
                  </strong>
                </p>
              )}
            </div>
          </>
        ) : (
          <p className="py-6 text-center text-xs text-slate-500">
            Monthly onboarding summary is unavailable.
          </p>
        )}
      </div>
    </section>
  );
};

const ProjectOnboardingDashboardSummary = ({ role }) => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const today = getIndiaToday();
    const month = today.slice(0, 7);

    const loadSummary = async () => {
      try {
        const response = await getProjectOnboardingSummary(role, month, today);
        if (response?.success === false) {
          throw new Error(
            response.message || "Unable to load onboarding summary.",
          );
        }
        if (active) setSummary(normalizeProjectOnboardingSummary(response));
      } catch (requestError) {
        if (active) {
          setError(
            requestError?.response?.data?.message ||
              requestError?.message ||
              "Unable to load onboarding summary.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSummary();
    return () => {
      active = false;
    };
  }, [role]);

  const today = getIndiaToday();
  return (
    <ProjectOnboardingSummaryCard
      summary={summary}
      month={today.slice(0, 7)}
      loading={loading}
      error={error}
    />
  );
};

export default ProjectOnboardingDashboardSummary;
