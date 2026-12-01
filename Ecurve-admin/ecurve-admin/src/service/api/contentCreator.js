import api from "../Interceptor/axios";

export const createContentCreator = async (payload) => {
  const response = await api.post("/admin/create-content-creator", payload);
  return response.data;
};

export const getAdminContentCreators = async (isActive = "") => {
  const config = isActive ? { params: { isActive } } : undefined;
  const response = await api.get("/admin/content-creators", config);
  return response.data;
};

export const getAdminContentCreator = async (userId) => {
  const response = await api.get(`/admin/content-creators/${userId}`);
  return response.data;
};

export const updateAdminContentCreatorContract = async (
  userId,
  monthlyVideoTarget,
  monthlySalary,
) => {
  const response = await api.put(
    `/admin/content-creators/${userId}/contract`,
    { monthlyVideoTarget, monthlySalary },
  );
  return response.data;
};

export const updateContentCreatorPassword = async (userId, newPassword) => {
  const response = await api.put(
    `/admin/content-creators/${userId}/password`,
    { newPassword },
  );
  return response.data;
};

export const updateContentCreatorStatus = async (userId, isActive) => {
  const response = await api.patch(
    `/admin/content-creators/${userId}/status`,
    { isActive },
  );
  return response.data;
};

export const deleteAdminContentCreator = async (userId) => {
  const response = await api.delete(`/admin/content-creators/${userId}`);
  return response.data;
};

export const loginContentCreator = async (credentials) => {
  const response = await api.post("/content-creators/login", credentials);
  return response.data;
};

export const getTrainerContentCreators = async () => {
  const response = await api.get("/trainer/content-creators");
  return response.data;
};

export const updateContentCreatorContract = async (
  creatorId,
  monthlyVideoTarget,
  monthlySalary,
) => {
  const response = await api.put(
    `/trainer/content-creators/${creatorId}/contract`,
    { monthlyVideoTarget, monthlySalary },
  );
  return response.data;
};

export const getContentCreatorTasks = async (creatorId, month) => {
  const response = await api.get("/trainer/content-creator-tasks", {
    params: { creatorId, month },
  });
  return response.data;
};

const buildContentCreatorTaskBody = (payload) => {
  if (!payload.logo) return payload;

  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value);
    }
  });
  return formData;
};

export const createContentCreatorTask = async (payload) => {
  const body = buildContentCreatorTaskBody(payload);
  const config =
    body instanceof FormData
      ? { headers: { "Content-Type": "multipart/form-data" } }
      : undefined;
  const response = await api.post("/trainer/content-creator-tasks", body, config);
  return response.data;
};

export const updateContentCreatorTask = async (taskId, payload) => {
  const body = buildContentCreatorTaskBody(payload);
  const config =
    body instanceof FormData
      ? { headers: { "Content-Type": "multipart/form-data" } }
      : undefined;
  const response = await api.patch(
    `/trainer/content-creator-tasks/${taskId}`,
    body,
    config,
  );
  return response.data;
};

export const deleteContentCreatorTask = async (taskId) => {
  const response = await api.delete(
    `/trainer/content-creator-tasks/${taskId}`,
  );
  return response.data;
};

export const getTrainerContentCreatorVideos = async (filters = {}) => {
  const response = await api.get("/trainer/content-creator-videos", {
    params: filters,
  });
  return response.data;
};

export const getPendingContentCreatorVideos = async () =>
  getTrainerContentCreatorVideos({ status: "pending" });

export const reviewContentCreatorVideo = async (
  submissionId,
  status,
  comment,
) => {
  const payload = { status };
  if (comment?.trim()) payload.comment = comment.trim();

  const response = await api.patch(
    `/trainer/content-creator-videos/${submissionId}/review`,
    payload,
  );
  return response.data;
};
