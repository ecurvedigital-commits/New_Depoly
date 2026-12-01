const toCount = (value) => {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const normalizeProjectOnboardingSummary = (response) => {
  const data =
    response?.data?.summary ||
    response?.summary ||
    response?.data ||
    response ||
    {};
  const targetProjects = toCount(
    data.targetProjects ?? data.monthlyTarget ?? data.target,
  );
  const achievedProjects = toCount(
    data.achievedProjects ??
      data.projectsAchieved ??
      data.achievedCount ??
      data.totalAchieved,
  );
  const dailyGoal =
    toCount(data.dailyGoal ?? data.dailyTarget ?? data.dailyTargetProjects) ??
    (targetProjects == null ? null : Math.floor(targetProjects / 26));
  const remainingProjects =
    toCount(data.remainingProjects ?? data.remaining) ??
    (targetProjects == null || achievedProjects == null
      ? null
      : Math.max(0, targetProjects - achievedProjects));
  const progressPercent =
    toCount(data.progressPercent ?? data.achievementPercentage) ??
    (targetProjects > 0 && achievedProjects != null
      ? Math.min(100, (achievedProjects / targetProjects) * 100)
      : 0);

  return {
    month: data.month || data.monthKey || "",
    date: data.date || "",
    targetProjects,
    achievedProjects,
    dailyGoal,
    achievedToday: toCount(
      data.achievedToday ??
        data.todayAchieved ??
        data.todayAchievedProjects ??
        data.projectsAchievedToday,
    ),
    remainingProjects,
    progressPercent,
    status:
      data.status ||
      (targetProjects == null
        ? "Target not set"
        : achievedProjects >= targetProjects
          ? "Target achieved"
          : "In progress"),
  };
};
