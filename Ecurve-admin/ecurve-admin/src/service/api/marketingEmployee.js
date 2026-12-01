import api from "../Interceptor/axios";

export const createMarketingEmployee = async (employee) => {
  const formData = new FormData();
  Object.entries(employee).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      formData.append(key, value);
    }
  });

  const response = await api.post("/admin/marketing-employees", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const getMarketingEmployees = async (isActive = "") => {
  const config = isActive ? { params: { isActive } } : undefined;
  const response = await api.get("/admin/marketing-employees", config);
  return response.data;
};

export const updateMarketingEmployeeStatus = async (userId, isActive) => {
  const response = await api.patch(
    `/admin/marketing-employees/${userId}/status`,
    { isActive },
  );
  return response.data;
};

export const deleteMarketingEmployee = async (userId) => {
  const response = await api.delete(`/admin/marketing-employees/${userId}`);
  return response.data;
};
