import api from "../Interceptor/axios";

export const getActiveClients = async () => {
  const response = await api.get("/active-clients/all");
  return response.data;
};

export const getAdminActiveClientsWithPromises = async () => {
  const response = await api.get("/active-clients/admin-list");
  return response.data;
};

export const addActiveClientPromise = async (clientId, promise, lastDate) => {
  const response = await api.post(
    `/active-clients/${encodeURIComponent(clientId)}/promises`,
    { promise, lastDate },
  );
  return response.data;
};

export const getActiveClientPromises = async (clientId) => {
  const response = await api.get(
    `/active-clients/${encodeURIComponent(clientId)}/promises`,
  );
  return response.data;
};

export const updateActiveClientPromise = async (
  clientId,
  promiseId,
  updates,
) => {
  const response = await api.patch(
    `/active-clients/${encodeURIComponent(clientId)}/promises/${encodeURIComponent(promiseId)}`,
    updates,
  );
  return response.data;
};

export const deleteActiveClientPromise = async (clientId, promiseId) => {
  const response = await api.delete(
    `/active-clients/${encodeURIComponent(clientId)}/promises/${encodeURIComponent(promiseId)}`,
  );
  return response.data;
};

export const assignActiveClientProject = async (data) => {
  const response = await api.post("/active-clients/assign", data);
  return response.data;
};

export const deleteActiveClientProject = async (id) => {
  const response = await api.delete(`/active-clients/${id}`);
  return response.data;
};

export const getEmployeeAssignedProjects = async () => {
  const response = await api.get("/active-clients/my-projects");
  return response.data;
};

export const submitDailyResponsibility = async (formData) => {
  const response = await api.post("/active-clients/submit-daily", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};
