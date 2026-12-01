import api from "../Interceptor/axios";

export const getMarketingProfile = async () => {
  const response = await api.get("/marketing/profile");
  return response.data;
};

export const updateMarketingProfile = async (profile) => {
  const formData = new FormData();
  Object.entries(profile).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value);
    }
  });

  const response = await api.patch("/marketing/profile", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const deactivateMarketingProfile = async () => {
  const response = await api.delete("/marketing/profile");
  return response.data;
};
