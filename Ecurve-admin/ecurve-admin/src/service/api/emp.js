import api from "../Interceptor/axios";

export const createEmployee = async (data) => {
  const formData = new FormData();

  formData.append("name", data.name);
  formData.append("email", data.email);
  formData.append("password", data.password);
  formData.append("phone", data.phone);
  formData.append("designation", data.designation);
  formData.append("department", data.department);

  if (data.profilePhoto) {
    formData.append("profilePhoto", data.profilePhoto);
  }

  const response = await api.post("/admin/create-employee", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const getEmployeeClientProjects = async () => {
  const response = await api.get("/employee/client-projects");
  return response.data;
};
