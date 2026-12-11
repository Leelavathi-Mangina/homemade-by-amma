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

export async function uploadProductImage(productId, file) {
  const formData = new FormData();

  formData.append("image", file);

  const response = await fetch(
    `${API_BASE_URL}/products/${productId}/images`,
    {
      method: "POST",
      credentials: "include",
      body: formData,
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message);
  }

  return result.data;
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

export async function replaceProductImage(
  productId,
  publicId,
  file
) {
  const formData = new FormData();

  formData.append("publicId", publicId);
  formData.append("image", file);

  const response = await fetch(
    `${API_BASE_URL}/products/${productId}/images`,
    {
      method: "PATCH",
      credentials: "include",
      body: formData,
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message);
  }

  return result.data;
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