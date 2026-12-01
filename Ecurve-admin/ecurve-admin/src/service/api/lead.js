import api from "../Interceptor/axios";

export const getLeads = async () => {
  const response = await api.get("/leads");
  return response.data;
};

export const createLead = async (payload) => {
  const response = await api.post("/leads", payload);
  return response.data;
};

export const deleteLead = async (leadId) => {
  const response = await api.delete(`/leads/${leadId}`);
  return response.data;
};
