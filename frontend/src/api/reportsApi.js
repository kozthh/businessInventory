import { getAuthToken } from "../api";

const apiBase = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

function requestError(message, status) {
  const error = new Error(message);
  if (status !== undefined) error.status = status;
  return error;
}

async function getReport(path, query, signal, reportName) {
  let response;
  try {
    const headers = new Headers();
    const token = getAuthToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);

    response = await fetch(`${apiBase}/api/reports/${path}?${query}`, {
      method: "GET",
      credentials: "omit",
      headers,
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw requestError(`Unable to connect while loading ${reportName}. Check your connection and retry.`);
  }

  if (response.status === 401) {
    throw requestError("Your session has expired. Please sign in again.", 401);
  }
  if (!response.ok) {
    throw requestError(`Unable to load ${reportName} (HTTP ${response.status}). Please retry.`);
  }

  try {
    return await response.json();
  } catch {
    throw requestError(`The ${reportName} response could not be read. Please retry.`);
  }
}

export function getSalesPerDay(from, to, signal) {
  const query = new URLSearchParams({ from, to });
  return getReport("sales-per-day", query, signal, "daily sales");
}

export function getBestSellers(from, to, limit, signal) {
  const query = new URLSearchParams({
    from,
    to,
    limit: String(limit),
  });
  return getReport("best-sellers", query, signal, "best sellers");
}
