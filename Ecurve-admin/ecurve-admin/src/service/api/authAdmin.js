import api from "../Interceptor/axios";

export const loginAdmin = async ({ email, password }) => {
  const formData = new FormData();
  formData.append("email", email);
  formData.append("password", password);

  const response = await api.post("/admin/login", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const logoutAdmin = async () => {
  const response = await api.post("/admin/logout");
  return response.data;
};
