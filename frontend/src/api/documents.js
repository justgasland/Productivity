import client from './client';

export const listDocuments = () => client.get('/documents').then((r) => r.data.documents);
export const getDocument = (id) => client.get(`/documents/${id}`).then((r) => r.data.document);
export const getVersions = (id) => client.get(`/documents/${id}/versions`).then((r) => r.data.versions);
export const createDocument = (payload) => client.post('/documents', payload).then((r) => r.data.document);
export const saveContent = (id, content, pageIndex = 0) =>
  client.put(`/documents/${id}/content`, { content, pageIndex }).then((r) => r.data.document);
export const getActivity = (id) => client.get(`/documents/${id}/activity`).then((r) => r.data.activity);
export const addPage = (id, title) => client.post(`/documents/${id}/pages`, { title }).then((r) => r.data.document);
export const updateSettings = (id, settings) =>
  client.patch(`/documents/${id}/settings`, settings).then((r) => r.data.document);
export const addCollaborator = (id, userId) =>
  client.post(`/documents/${id}/collaborators`, { userId }).then((r) => r.data.document);

export const submitDocument = (id) => client.post(`/documents/${id}/submit`).then((r) => r.data.document);
export const startReview = (id) => client.post(`/documents/${id}/start-review`).then((r) => r.data.document);
export const requestRevision = (id, note) =>
  client.post(`/documents/${id}/request-revision`, { note }).then((r) => r.data.document);
export const approveDocument = (id) => client.post(`/documents/${id}/approve`).then((r) => r.data.document);
export const rejectDocument = (id, note) =>
  client.post(`/documents/${id}/reject`, { note }).then((r) => r.data.document);
export const archiveDocument = (id) => client.post(`/documents/${id}/archive`).then((r) => r.data.document);

export const uploadDocument = (file, title) => {
  const form = new FormData();
  form.append('file', file);
  if (title) form.append('title', title);
  return client.post('/uploads', form, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data.document);
};
