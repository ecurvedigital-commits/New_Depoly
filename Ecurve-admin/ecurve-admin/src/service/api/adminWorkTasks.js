import api from "../Interceptor/axios";

export const getAdminWorkTaskUsers = async () => {
  const response = await api.get("/admin/work-task-users");
  return response.data;
};

export const getAdminWorkTasks = async (filters = {}) => {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== "" && value != null),
  );
  const response = await api.get("/admin/work-tasks", { params });
  return response.data;
};

export const deleteAdminWorkTask = async (taskType, taskId) => {
  const response = await api.delete(
    `/admin/work-tasks/${taskType}/${taskId}`,
  );
  return response.data;
};
