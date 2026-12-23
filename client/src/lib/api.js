export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

// fetch wrapper: sends cookies, parses JSON and throws readable errors.
export async function api(path, { method = "GET", body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: "include",
      signal,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new Error("Can't reach the server. Check your connection and try again.");
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // empty or non-JSON body
  }

  if (!res.ok || data?.success === false) {
    const error = new Error(data?.message || `Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return data;
}

export const formatPrice = (listing) => {
  const price = listing.offer ? listing.discountPrice : listing.regularPrice;
  return `$${Number(price || 0).toLocaleString("en-US")}`;
};

export const DEFAULT_AVATAR =
  "https://ui-avatars.com/api/?background=047857&color=fff&name=";
