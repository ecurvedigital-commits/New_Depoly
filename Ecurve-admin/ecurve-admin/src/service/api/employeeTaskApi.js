import api from "../Interceptor/axios";

export const getAllEmployeeTasks = async (params = {}) => {
  const response = await api.get("/admin/employee-tasks", { params });
  return response.data;
};

export const updateTaskStatus = async (taskId, status) => {
  const response = await api.put(`/admin/employee-tasks/${taskId}/status`, {
    status: status,
  });
  return response.data;
};
