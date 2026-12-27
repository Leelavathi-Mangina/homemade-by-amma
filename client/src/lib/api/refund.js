import API_BASE_URL from "./config";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Request failed");
  }

  return result.data;
}

export function getAdminOrder(orderId) {
  return request(
    `/admin/orders/${encodeURIComponent(orderId)}`
  );
}

export function cancelAndRefund(orderId, reason, exceptionApproved) {
  return request(
    `/admin/orders/${encodeURIComponent(orderId)}/cancel-and-refund`,
    {
      method: "POST",
      body: JSON.stringify({
        reason,
        exceptionApproved,
      }),
    }
  );
}

export function refreshRefundStatus(orderId) {
  return request(
    `/admin/orders/${encodeURIComponent(orderId)}/refund-status`,
    {
      method: "POST",
    }
  );
}