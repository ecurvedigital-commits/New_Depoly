import api from "../Interceptor/axios";

export const getAdminUsers = async (role = "") => {
  const url = role ? `/admin/users?role=${role}` : "/admin/users";
  const response = await api.get(url);
  return response.data;
};

export const deleteEmployee = async (userId) => {
  const response = await api.delete(`/admin/employee/${userId}`);
  return response.data;
};

export const changeEmployeePassword = async (userId, newPassword) => {
  const response = await api.put(`/admin/employee/${userId}/password`, {
    newPassword,
  });
  return response.data;
};
