export const runtime = "nodejs";

const MAX_IMAGE_SIZE = 4 * 1024 * 1024;

function failure(message, status) {
  return Response.json(
    { success: false, message, data: null },
    { status }
  );
}

async function handleImage(request, method) {
  const cookie = request.headers.get("cookie");

  if (!cookie) {
    return failure("Not authorized", 401);
  }

  const origin = request.headers.get("origin");

  const backendOrigin = (
    process.env.BACKEND_ORIGIN || "http://localhost:5000"
  ).replace(/\/+$/, "");

  if (process.env.VERCEL && !process.env.BACKEND_ORIGIN) {
    return failure("Backend configuration unavailable", 502);
  }

  let form;

  try {
    form = await request.formData();
  } catch {
    return failure("Invalid image upload request", 400);
  }

  const productId = form.get("productId");
  const file = form.get("image");
  const publicId = form.get("publicId");

  if (
    typeof productId !== "string" ||
    !/^[a-zA-Z0-9_-]+$/.test(productId)
  ) {
    return failure("Invalid product ID", 400);
  }

  if (!(file instanceof File) || file.size === 0) {
    return failure("Please select an image", 400);
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return failure("Use a JPEG, PNG or WebP image", 415);
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return failure("Image must be 4 MB or smaller", 413);
  }

  const outgoing = new FormData();
  outgoing.append("image", file);

  if (method === "PATCH") {
    if (typeof publicId !== "string" || !publicId.trim()) {
      return failure("Existing image ID is required", 400);
    }

    outgoing.append("publicId", publicId);
  }

  try {
    const headers = new Headers();
    headers.set("cookie", cookie);

    if (origin) {
      headers.set("origin", origin);
    }

    const response = await fetch(
      `${backendOrigin}/api/products/${encodeURIComponent(productId)}/images`,
      {
        method,
        headers,
        body: outgoing,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(90000),
      }
    );

    const result = await response.json().catch(() => null);

    if (!result) {
      return failure("Image service returned an invalid response", 502);
    }

    return Response.json(result, { status: response.status });
  } catch {
    return failure(
      "Unable to reach the image service. Check the product before retrying.",
      502
    );
  }
}

export async function POST(request) {
  return handleImage(request, "POST");
}

export async function PATCH(request) {
  return handleImage(request, "PATCH");
}