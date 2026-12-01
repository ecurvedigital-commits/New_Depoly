import api from "../Interceptor/axios";

export const getTrainerDashboard = async () => {
  const response = await api.get("/trainer/dashboard");
  return response.data;
};

export const getTrainerProfile = async () => {
  const response = await api.get("/trainer/profile");
  return response.data;
};

export const getAssignedProjects = async () => {
  const response = await api.get("/trainer/projects");
  return response.data;
};

export const getTrainerClientProjects = async () => {
  const response = await api.get("/trainer/client-projects");
  return response.data;
};

export const getTrainerClientProjectAssignments = async () => {
  const response = await api.get("/trainer/client-project-assignments");
  return response.data;
};

export const assignTrainerClientProject = async (clientProjectId, employeeId) => {
  const response = await api.post("/trainer/client-project-assignments", {
    clientProjectId,
    employeeId,
  });
  return response.data;
};

export const getAssignedTasks = async () => {
  const response = await api.get("/trainer/tasks");
  return response.data;
};

export const createTrainerTask = async (task) => {
  const response = await api.post("/trainer/tasks", task);
  return response.data;
};

export const updateTaskStatus = async (taskId, status) => {
  const response = await api.patch(`/trainer/tasks/${taskId}/status`, {
    status,
  });
  return response.data;
};

export const assignTaskToEmployee = async (taskId, employeeId) => {
  const response = await api.patch(
    `/trainer/tasks/${taskId}/assign-employee`,
    { employeeId },
  );
  return response.data;
};

export const getTrainerEmployees = async () => {
  const response = await api.get("/trainer/employees");
  return response.data;
};

export const getTrainerClientProjectAssignmentEmployees = async () => {
  const response = await api.get(
    "/trainer/client-project-assignment-employees",
  );
  return response.data;
};

export const getTrainerClientProjectTaskDailyReport = async (
  employeeId,
  date,
) => {
  const params = { employeeId };
  if (date) params.date = date;
  const response = await api.get(
    "/trainer/client-project-task-daily-report",
    { params },
  );
  return response.data;
};

export const getTrainerClientProjectTaskUploads = async (employeeId, date) => {
  const response = await api.get(
    "/trainer/client-project-task-uploads",
    { params: { employeeId, date } },
  );
  return response.data;
};

export const deleteTrainerClientProjectTaskUpload = async (taskId) => {
  const response = await api.delete(
    `/trainer/client-project-task-uploads/${encodeURIComponent(taskId)}`,
  );
  return response.data;
};

export const getTrainerProjectUploadProductivityEmployees = async () => {
  const response = await api.get(
    "/trainer/project-upload-productivity/employees",
  );
  return response.data;
};

export const getTrainerEmployeeProjectUploadProductivity = async (
  employeeId,
) => {
  const response = await api.get(
    `/trainer/project-upload-productivity/employees/${encodeURIComponent(employeeId)}`,
  );
  return response.data;
};

export const getTrainerTaskSubmissions = async () => {
  const response = await api.get("/trainer/task-submissions");
  return response.data;
};

export const reviewTrainerTaskSubmission = async (
  submissionId,
  status,
  comment,
) => {
  const payload = { status };
  if (comment?.trim()) payload.comment = comment.trim();

  const response = await api.patch(
    `/trainer/task-submissions/${submissionId}/review`,
    payload,
  );
  return response.data;
};

export const assignProjectToEmployees = async (projectId, employeeIds) => {
  const response = await api.post(
    `/trainer/projects/${projectId}/assign-employees`,
    { employeeIds },
  );
  return response.data;
};

export const markTrainerProjectComplete = async (projectId) => {
  const response = await api.patch(`/trainer/projects/${projectId}/status`, {
    status: "completed",
  });
  return response.data;
};
