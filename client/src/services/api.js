const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

// Expected backend shape: { data } on success, { message } on error
export async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("token");
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    localStorage.removeItem("token");
    window.location.assign("/login");
  }
  if (!res.ok)
    throw Object.assign(
      new Error(json.message || "Request failed. Try again."),
      { status: res.status },
    );
  return json.data;
}
