import api from "../Interceptor/axios";

export const broadcastAnnouncement = async (data) => {
  const response = await api.post("/announcements/broadcast", data);
  return response.data;
};

export const getMyAnnouncementsFeed = async () => {
  const response = await api.get("/announcements/my-feed");
  return response.data;
};

export const getEmployeesList = async () => {
  const response = await api.get("/announcements/employees-list");
  return response.data;
};

export const sendDirectAnnouncement = async (data) => {
  const response = await api.post("/announcements/send-direct", data);
  return response.data;
};
