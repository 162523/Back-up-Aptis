import axiosInstance from "@shared/config/axios";

export const fetchDashboardStats = async () => {
  try {
    const [teachers, classes, sessions, requests] = await Promise.all([
      axiosInstance.get("/users/teachers"),
      axiosInstance.get("/classes"),
      axiosInstance.get("/sessions/all"),
      axiosInstance.get("/session-requests/all"),
    ]);

    const teacherList = teachers.data?.data?.teachers || [];
    const teacherTotal = teachers.data?.data?.pagination?.total ?? teacherList.length;
    const classList = classes.data?.data || [];
    const sessionList = sessions.data?.data || [];
    const requestList = requests.data?.data || [];

    return {
      teacherCount: teacherTotal,
      studentCount: 0, // Will be implemented
      activeClasses: classList.length,
      ongoingSessions: sessionList.filter((s) => s.status === "ON_GOING").length,
      upcomingSessions: sessionList.filter((s) => s.status === "NOT_STARTED").length,
      completedSessions: sessionList.filter((s) => s.status === "COMPLETE").length,
      totalSubmissions: 0,
      pendingRequests: requestList.length,
    };
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return {
      teacherCount: 0,
      studentCount: 0,
      activeClasses: 0,
      ongoingSessions: 0,
      upcomingSessions: 0,
      completedSessions: 0,
      totalSubmissions: 0,
      pendingRequests: 0,
    };
  }
};

export const fetchRecentActivities = async () => {
  try {
    const response = await axiosInstance.get("/activities/recent");
    return response.data;
  } catch (error) {
    console.error("Error fetching recent activities:", error);
    return [];
  }
};

export const fetchPendingRequests = async () => {
  try {
    const response = await axiosInstance.get("/session-requests/all");
    return response.data.data || [];
  } catch (error) {
    console.error("Error fetching pending requests:", error);
    return [];
  }
};

export const approveSessionRequest = async (sessionId, requestId) => {
  try {
    await axiosInstance.patch(`/session-requests/${sessionId}/approve`, { requestId });
    return true;
  } catch (error) {
    console.error("Error approving request:", error);
    return false;
  }
};

export const rejectSessionRequest = async (sessionId, requestId) => {
  try {
    await axiosInstance.patch(`/session-requests/${sessionId}/reject`, { requestId });
    return true;
  } catch (error) {
    console.error("Error rejecting request:", error);
    return false;
  }
};
