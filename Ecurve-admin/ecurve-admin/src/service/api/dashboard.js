import api from "../Interceptor/axios";

export const getAdminDashboardData = async () => {
  const response = await api.get("/admin/dashboard");
  return response.data;
};

export const getAdminProjectUploadProductivityEmployees = async () => {
  const response = await api.get(
    "/admin/project-upload-productivity/employees",
  );
  return response.data;
};

export const getAdminEmployeeProjectUploadProductivity = async (
  employeeId,
) => {
  const response = await api.get(
    `/admin/project-upload-productivity/employees/${encodeURIComponent(employeeId)}`,
  );
  return response.data;
};

export const getAdminClientProjectTaskDailyReport = async (
  employeeId,
  date,
) => {
  const params = { employeeId };
  if (date) params.date = date;
  const response = await api.get("/admin/client-project-task-daily-report", {
    params,
  });
  return response.data;
};
