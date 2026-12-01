import api from "../Interceptor/axios";

export const getStaffReview = async (userId, params = {}) => {
  const response = await api.get(`/admin/staff-review/${userId}`, { params });
  return response.data;
};

export const adjustSalary = async (userId, salary) => {
  const response = await api.put(`/admin/adjust-salary/${userId}`, { salary });
  return response.data;
};
