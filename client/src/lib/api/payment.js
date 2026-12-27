import API_BASE_URL from "./config";

async function paymentRequest(endpoint, body) {
  const response = await fetch(
    `${API_BASE_URL}/payments/${endpoint}`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Payment request failed");
  }

  return result.data;
}

export function createRazorpayOrder(orderId) {
  return paymentRequest("create-order", { orderId });
}

export function verifyPayment(paymentData) {
  return paymentRequest("verify", paymentData);
}