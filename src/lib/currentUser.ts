export function getCurrentUserId(): string {
  if (typeof window === 'undefined') return 'guest-user';
  try {
    const rawUser =
      localStorage.getItem('sart_user_session') ||
      localStorage.getItem('user') ||
      localStorage.getItem('sart_user') ||
      localStorage.getItem('userInfo') ||
      localStorage.getItem('sartUser');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      const uid = parsed?._id || parsed?.id || parsed?.userId || parsed?.email;
      if (uid) return String(uid);
    }

    const rawStore = localStorage.getItem('sart-storage-v2');
    if (rawStore) {
      const storeParsed = JSON.parse(rawStore);
      const u = storeParsed?.state?.user;
      const suid = u?._id || u?.id || u?.userId || u?.email;
      if (suid) return String(suid);
    }

    const rawToken =
      localStorage.getItem('token') ||
      localStorage.getItem('authToken') ||
      localStorage.getItem('sart_token') ||
      localStorage.getItem('userToken');
    if (rawToken && rawToken.includes('.')) {
      const payload = JSON.parse(
        atob(rawToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
      );
      const tid = payload?.id || payload?._id || payload?.userId || payload?.email;
      if (tid) return String(tid);
    }
  } catch {
    // ignore storage/parse errors
  }
  return 'guest-user';
}

export function getUserKey(baseKey: string, userId?: string): string {
  const uid = userId || getCurrentUserId();
  return `${baseKey}_${uid}`;
}

export function getAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const t =
      localStorage.getItem('token') ||
      localStorage.getItem('authToken') ||
      localStorage.getItem('sart_token') ||
      localStorage.getItem('userToken');
    if (t) return { Authorization: `Bearer ${t}` };
  } catch {
    // ignore
  }
  return {};
}
