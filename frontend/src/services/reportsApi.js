import api from './api';

export async function fetchReports(caseId) {
  const res = await api.get(`/cases/${caseId}/reports`);
  return res.data.data;
}

export async function generateReport(caseId, { format, title }) {
  const res = await api.post(`/cases/${caseId}/reports`, { format, title });
  return res.data.data;
}

const FORMAT_EXTENSIONS = { PDF: 'pdf', CSV: 'csv', JSON: 'json' };

export async function downloadReport(report) {
  try {
    const res = await api.get(`/reports/${report.id}/download`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${report.reportId}.${FORMAT_EXTENSIONS[report.format] ?? 'txt'}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    // With responseType: 'blob', a JSON error body also arrives as a Blob —
    // decode it back so getErrorMessage() can read it normally.
    if (error.response?.data instanceof Blob && error.response.data.type?.includes('json')) {
      const text = await error.response.data.text();
      try {
        error.response.data = JSON.parse(text);
      } catch {
        // leave as-is if it wasn't actually JSON
      }
    }
    throw error;
  }
}
