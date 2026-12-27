import API_BASE_URL from "./config";

export async function getDashboardStats(signal) {
  const response = await fetch(
    `${API_BASE_URL}/admin/dashboard/stats`,
    {
      credentials: "include",
      cache: "no-store",
      signal,
    }
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || "Unable to load dashboard statistics"
    );
  }

  return result.data;
}
