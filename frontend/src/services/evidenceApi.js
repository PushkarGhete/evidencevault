import api from './api';

export async function fetchEvidenceList(params) {
  const res = await api.get('/evidence', { params });
  return res.data;
}

export async function fetchEvidence(id) {
  const res = await api.get(`/evidence/${id}`);
  return res.data.data;
}

export async function uploadEvidence({ file, caseId, metadata }, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('caseId', caseId);
  for (const [key, value] of Object.entries(metadata ?? {})) {
    if (value) formData.append(key, value);
  }
  const res = await api.post('/evidence', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return res.data.data;
}

export async function downloadEvidence(id, fileName) {
  try {
    const res = await api.get(`/evidence/${id}/download`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || 'evidence';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    // With responseType: 'blob', an error JSON body also arrives as a Blob —
    // decode it back to JSON so getErrorMessage() can read it normally.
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

export async function verifyEvidence(id) {
  const res = await api.post(`/evidence/${id}/verify`);
  return res.data.data;
}

export async function transferCustody(id, { toUserId, reason }) {
  const res = await api.post(`/evidence/${id}/transfer`, { toUserId, reason });
  return res.data.data;
}

export async function fetchEvidenceCustodyEvents(id) {
  const res = await api.get(`/evidence/${id}/custody-events`);
  return res.data.data;
}
