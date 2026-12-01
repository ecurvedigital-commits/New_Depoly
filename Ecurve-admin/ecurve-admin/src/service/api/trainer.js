import api from "../Interceptor/axios";

export const createTrainer = async (data) => {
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

  const response = await api.post("/admin/create-trainer", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const getAdminTrainers = async () => {
  const response = await api.get("/admin/trainers");
  return response.data;
};

export const deleteTrainerCreatorTask = async (taskId) => {
  const response = await api.delete(
    `/trainer/content-creator-tasks/${taskId}`,
  );
  return response.data;
};
