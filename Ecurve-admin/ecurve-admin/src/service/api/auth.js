import api from "../Interceptor/axios";

export const loginUser = async ({ email, password, role }) => {
  const formData = new FormData();
  formData.append("email", email);
  formData.append("password", password);
  if (role) formData.append("role", role);

  const response = await api.post("/auth/login", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const logoutUser = async () => {
  const response = await api.post("/auth/logout");
  return response.data;
};

export const loginHr = async (credentials) => {
  const response = await api.post("/admin/hr/login", credentials);
  return response.data;
};

export const loginTrainer = async (credentials) => {
  const response = await api.post("/admin/trainer/login", credentials);
  return response.data;
};
