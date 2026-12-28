import API_BASE_URL from "./config";

export async function getProducts(category = "", search = "") {
  const params = new URLSearchParams();

  if (category) {
    params.append("category", category);
  }

  if (search) {
    params.append("search", search);
  }

  const url = `${API_BASE_URL}/products${
    params.toString() ? `?${params.toString()}` : ""
  }`;

  const response = await fetch(url, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch products");
  }

  const result = await response.json();

  return result.data;
}

export async function getFeaturedProducts() {
  const response = await fetch(
    `${API_BASE_URL}/products/featured`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch featured products");
  }

  const result = await response.json();

  return result.data;
}

export async function getProductBySlug(slug) {
  const response = await fetch(
    `${API_BASE_URL}/products/${slug}`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch product");
  }

  const result = await response.json();

  return result.data;
}


export async function updateProductAvailability(
  slug,
  isAvailable
) {
  const response = await fetch(
    `${API_BASE_URL}/products/${slug}/availability`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        isAvailable,
      }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message);
  }

  return result.data;
}

export async function updateFeaturedStatus(
  slug,
  featured
) {
  const response = await fetch(
    `${API_BASE_URL}/products/${slug}/featured`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        featured,
      }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message);
  }

  return result.data;
}

export async function updateProduct(productId, productData) {
  const response = await fetch(
    `${API_BASE_URL}/products/${productId}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(productData),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message);
  }

  return result.data;
}

async function sendProductImage(productId, file, publicId) {
  if (!file || file.size > 4 * 1024 * 1024) {
    throw new Error("Choose an image no larger than 4 MB");
  }

  const formData = new FormData();

  formData.append("productId", productId);
  formData.append("image", file);

  if (publicId) {
    formData.append("publicId", publicId);
  }

  const response = await fetch("/api/product-image-upload", {
    method: publicId ? "PATCH" : "POST",
    credentials: "include",
    body: formData,
  });

  const result = await response.json().catch(() => null);

  if (!result) {
    throw new Error(
      "Image upload failed. Refresh the product before retrying."
    );
  }

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Image upload failed");
  }

  return result.data;
}

export async function uploadProductImage(productId, file) {
  return sendProductImage(productId, file);
}


export async function deleteProductImage(
  productId,
  publicId
) {
  const response = await fetch(
    `${API_BASE_URL}/products/${productId}/images`,
    {
      method: "DELETE",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        publicId,
      }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message);
  }

  return result.data;
}

export async function replaceProductImage(productId, publicId, file) {
  return sendProductImage(productId, file, publicId);
}


export async function getAdminProducts() {
  const response = await fetch(
    `${API_BASE_URL}/products/admin/all`,
    {
      credentials: "include",
      cache: "no-store",
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message);
  }

  return result.data;
}

export async function createProduct(productData) {
  const response = await fetch(`${API_BASE_URL}/admin/products`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(productData),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to create product");
  }

  return result.data;
}
