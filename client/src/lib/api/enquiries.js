import API_BASE_URL from "./config";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}/enquiries${path}`, {
    credentials: "include",
    cache: "no-store",
    ...options,
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || "Unable to complete request");
  }

  return result;
}

export async function submitEnquiry(data) {
  return request("", {
    method: "POST",
    credentials: "omit",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function getEnquiries(page = 1, signal) {
  const result = await request(`?page=${page}`, { signal });

  return result.data;
}

export async function updateEnquiryStatus(id, status) {
  const result = await request(`/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });

  return result.data;
}
