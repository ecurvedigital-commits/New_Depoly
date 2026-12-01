import api from "../Interceptor/axios";

// Client Project Add karne ke liye (Jo aapke paas already hai)
export const addClientProject = async (data) => {
  const response = await api.post("/client-project/add", data);
  return response.data;
};

// Client Project ki List lene ke liye (New API)
export const getClientProjects = async () => {
  const response = await api.get("/client-project/list");
  return response.data;
};

export const getClientProject = async (id) => {
  const response = await api.get(`/client-project/${encodeURIComponent(id)}`);
  return response.data;
};

export const updateClientProject = async (id, data) => {
  const response = await api.patch(
    `/client-project/${encodeURIComponent(id)}`,
    data,
  );
  return response.data;
};

export const updateClientProjectProgress = async (id, completionPercentage) => {
  const response = await api.patch(
    `/client-project/${encodeURIComponent(id)}/progress`,
    { completionPercentage },
  );
  return response.data;
};

export const deleteClientProject = async (id) => {
  const response = await api.delete(`/client-project/${encodeURIComponent(id)}`);
  return response.data;
};
