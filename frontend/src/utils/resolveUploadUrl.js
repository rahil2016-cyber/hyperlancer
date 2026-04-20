import api from '../services/api';

/** Turn stored paths like `/uploads/avatars/...` into a full URL for <img src>. */
export function resolveUploadUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const backendBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');
  return `${backendBase}${url.startsWith('/') ? '' : '/'}${url}`;
}

/** POST multipart field `image` to `/profiles/me/avatar`; returns stored avatar path/URL. */
export async function uploadProfileAvatarImage(file) {
  const fd = new FormData();
  fd.append('image', file);
  const { data } = await api.post('/profiles/me/avatar', fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  if (!data?.success) throw new Error(data?.message || 'Upload failed');
  return data.data?.avatarUrl;
}

/** POST multipart field `resume` to `/profiles/me/resume`; returns stored path and optional original file name. */
export async function uploadProfileResumeFile(file) {
  const fd = new FormData();
  fd.append('resume', file);
  const { data } = await api.post('/profiles/me/resume', fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  if (!data?.success) throw new Error(data?.message || 'Upload failed');
  return { resumeUrl: data.data?.resumeUrl, fileName: data.data?.fileName || file.name };
}
