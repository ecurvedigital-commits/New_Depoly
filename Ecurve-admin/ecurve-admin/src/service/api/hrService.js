import api from "../Interceptor/axios";

export const getHrProfile = async () => {
  const response = await api.get("/hr/profile");
  return response.data;
};

export const getHrDashboard = async () => {
  const response = await api.get("/hr/dashboard");
  return response.data;
};
