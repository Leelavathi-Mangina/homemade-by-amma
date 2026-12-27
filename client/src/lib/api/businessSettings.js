import API_BASE_URL from "./config";

async function request(path = "", options = {}) {
  const response = await fetch(
    `${API_BASE_URL}/business-settings${path}`,
    {
      credentials: "include",
      cache: "no-store",
      ...options,
    }
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Business settings request failed");
  }

  return result.data;
}

export function getBusinessSettings(signal) {
  return request("", { signal });
}

export function saveBusinessContact(contact) {
  return request("/contact", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(contact),
  });
}

export function uploadHeroImage(file) {
  const body = new FormData();
  body.append("image", file);

  return request("/hero-image", {
    method: "POST",
    body,
  });
}

export function removeHeroImage() {
  return request("/hero-image", {
    method: "DELETE",
  });
}
