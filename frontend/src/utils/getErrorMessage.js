/**
 * Extracts a user-facing message from an Axios error, preferring the
 * backend's structured `{ message, details }` response shape.
 */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (!data) return error?.message || fallback;
  if (Array.isArray(data.details) && data.details.length > 0) {
    return data.details.map((d) => d.message).join(' ');
  }
  return data.message || fallback;
}
