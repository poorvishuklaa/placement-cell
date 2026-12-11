import axios from 'axios';

// In production the React build is served by Express, so '/api' is same-origin.
// Set VITE_API_URL only when hosting the frontend separately (e.g. Vercel + Render).
export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? ''}/api`,
  withCredentials: true,
});

export const errorMessage = (err) => err?.response?.data?.message ?? err?.message ?? 'Something went wrong';

/** Downloads a CSV export from the API using the auth cookie. */
export async function downloadCsv(url, params, filename) {
  const res = await api.get(url, { params: { ...params, format: 'csv' }, responseType: 'blob' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(res.data);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
