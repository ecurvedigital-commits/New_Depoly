import { useEffect, useState } from "react";
import { AlertCircle, CalendarDays, Loader2, Save, Target } from "lucide-react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { ProjectOnboardingSummaryCard } from "../components/ProjectOnboardingSummary";
import { normalizeProjectOnboardingSummary } from "../utils/projectOnboarding";
import {
  getProjectOnboardingSummary,
  saveProjectOnboardingTarget,
} from "../service/api/projectOnboarding";

const getIndiaToday = () =>
  new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);

const ProjectOnboardingAgenda = ({ role }) => {
  const isAdmin = role === "admin";
  const [selectedDate, setSelectedDate] = useState(getIndiaToday);
  const [selectedMonth, setSelectedMonth] = useState(() =>
    getIndiaToday().slice(0, 7),
  );
  const [targetProjects, setTargetProjects] = useState("");
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [savingTarget, setSavingTarget] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [success, setSuccess] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;

    const loadSummary = async () => {
      try {
        const response = await getProjectOnboardingSummary(
          role,
          selectedMonth,
          selectedDate,
        );
        if (response?.success === false) {
          throw new Error(
            response.message || "Unable to load project onboarding summary.",
          );
        }
        if (active) {
          const normalized = normalizeProjectOnboardingSummary(response);
          setSummary(normalized);
          if (isAdmin && normalized.targetProjects != null) {
            setTargetProjects(String(normalized.targetProjects));
          }
        }
      } catch (requestError) {
        if (active) {
          setSummaryError(
            requestError?.response?.data?.message ||
              requestError?.message ||
              "Unable to load project onboarding summary.",
          );
        }
      } finally {
        if (active) setLoadingSummary(false);
      }
    };

    loadSummary();
    return () => {
      active = false;
    };
  }, [isAdmin, refreshVersion, role, selectedDate, selectedMonth]);

  const handleSaveTarget = async (event) => {
    event.preventDefault();
    const target = Number(targetProjects);
    if (!selectedMonth || !Number.isInteger(target) || target < 0) {
      setSaveError("Enter a valid whole-number monthly target (0 or more).");
      return;
    }

    setSavingTarget(true);
    setSaveError("");
    setSuccess("");
    try {
      const response = await saveProjectOnboardingTarget(
        selectedMonth,
        target,
      );
      if (response?.success === false) {
        throw new Error(response.message || "Unable to save monthly target.");
      }
      setTargetProjects(String(target));
      setSuccess(response?.message || "Monthly project target saved.");
      setLoadingSummary(true);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setSaveError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to save monthly target.",
      );
    } finally {
      setSavingTarget(false);
    }
  };

  const handleMonthChange = (event) => {
    setSelectedMonth(event.target.value);
    setSummaryError("");
    setSaveError("");
    setSuccess("");
    setLoadingSummary(true);
  };

  const handleDateChange = (event) => {
    setSelectedDate(event.target.value);
    setSummaryError("");
    setSuccess("");
    setLoadingSummary(true);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar role={isAdmin ? "admin" : "trainer"} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title="Monthly Project Agenda"
          role={isAdmin ? "admin" : "trainer"}
        />
        <main className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
          <section className="rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 p-6 text-white">
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-white/10 p-2.5 text-sky-300">
                <Target className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-black sm:text-2xl">
                  Monthly Project Onboarding Agenda
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  Track the monthly project target, achieved projects, and
                  India-time daily progress.
                </p>
              </div>
            </div>
          </section>

          <section className="grid gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="space-y-2 text-xs font-bold text-slate-700">
              <span>Target month</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={handleMonthChange}
                className="w-full rounded-xl border border-slate-200 px-3 py-3 text-xs font-medium outline-none focus:border-sky-500"
              />
            </label>
            <label className="space-y-2 text-xs font-bold text-slate-700">
              <span>Summary date</span>
              <input
                type="date"
                value={selectedDate}
                onChange={handleDateChange}
                className="w-full rounded-xl border border-slate-200 px-3 py-3 text-xs font-medium outline-none focus:border-sky-500"
              />
            </label>
            <div className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600">
              <CalendarDays className="h-4 w-4 text-sky-600" />
              India time (UTC+05:30)
            </div>
          </section>

          {isAdmin && (
            <form
              onSubmit={handleSaveTarget}
              className="grid gap-4 rounded-2xl border border-sky-100 bg-white p-5 shadow-sm sm:grid-cols-[1fr_auto] sm:items-end"
            >
              <label className="space-y-2 text-xs font-bold text-slate-700">
                <span>Monthly project onboarding target</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={targetProjects}
                  onChange={(event) => setTargetProjects(event.target.value)}
                  placeholder="Enter target projects"
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium outline-none focus:border-sky-500"
                />
              </label>
              <button
                type="submit"
                disabled={savingTarget || !selectedMonth}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-xs font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingTarget ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save monthly target
              </button>
            </form>
          )}

          {saveError && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              {saveError}
            </p>
          )}
          {success && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
              {success}
            </p>
          )}

          <ProjectOnboardingSummaryCard
            summary={summary}
            month={selectedMonth}
            loading={loadingSummary}
            error={summaryError}
          />
        </main>
      </div>
    </div>
  );
};

export default ProjectOnboardingAgenda;
