import api from "../Interceptor/axios";

export const assignTask = async (data) => {
  const response = await api.post("/tasks/assign", data);
  return response.data;
};

export const getAllTasks = async () => {
  const response = await api.get("/tasks/all");
  return response.data;
};

export const getMyTasks = async () => {
  const response = await api.get("/tasks/my-tasks");
  return response.data;
};

export const updateTaskStatus = async (taskId, status) => {
  const response = await api.put(`/tasks/update-status/${taskId}`, { status });
  return response.data;
};
