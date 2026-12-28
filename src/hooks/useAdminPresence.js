'use client';

import { useEffect, useRef } from 'react';

export const formatDuration = (totalSeconds = 0) => {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const useAdminPresence = (adminInfo) => {
  const idleTimer = useRef(null);
  const currentStatus = useRef('ACTIVE');
  const sessionIdRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !adminInfo?.email) return;

    let cancelled = false;

    const postPresence = (action, payload) => {
      fetch('/api/admin/rbac', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      }).catch(() => {});
    };

    const startSession = async () => {
      try {
        const res = await fetch('/api/admin/rbac', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'PRESENCE_START',
            adminEmail: adminInfo.email,
            adminName: adminInfo.name || adminInfo.email,
            adminRole: adminInfo.adminRole || adminInfo.role || 'ADMIN',
          }),
        });
        const data = await res.json();
        if (!cancelled && data.sessionId) {
          sessionIdRef.current = data.sessionId;
        }
      } catch {}
    };

    startSession();

    const sendStatus = (status, reason) => {
      if (!sessionIdRef.current) return;
      if (currentStatus.current === status && reason !== 'HEARTBEAT') return;
      currentStatus.current = status;
      postPresence('PRESENCE_STATUS', {
        sessionId: sessionIdRef.current,
        status,
        reason,
      });
    };

    const resetIdleTimer = () => {
      if (document.visibilityState === 'visible') {
        sendStatus('ACTIVE', 'USER_ACTIVITY');
      }
      if (idleTimer.current) clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => {
        sendStatus('INACTIVE', 'IDLE_TIMEOUT');
      }, 2 * 60 * 1000);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        sendStatus('INACTIVE', 'TAB_HIDDEN');
      } else {
        sendStatus('ACTIVE', 'TAB_VISIBLE');
        resetIdleTimer();
      }
    };

    const handleBlur = () => sendStatus('INACTIVE', 'WINDOW_BLUR');
    const handleFocus = () => {
      if (!document.hidden) sendStatus('ACTIVE', 'WINDOW_FOCUS');
    };

    const handleUnload = () => {
      if (!sessionIdRef.current) return;
      const body = JSON.stringify({
        action: 'PRESENCE_STATUS',
        sessionId: sessionIdRef.current,
        status: 'OFFLINE',
        reason: 'TAB_CLOSED',
      });
      navigator.sendBeacon('/api/admin/rbac', new Blob([body], { type: 'application/json' }));
    };

    const heartbeat = setInterval(() => {
      sendStatus(currentStatus.current, 'HEARTBEAT');
    }, 30 * 1000);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('mousemove', resetIdleTimer);
    window.addEventListener('keydown', resetIdleTimer);

    return () => {
      cancelled = true;
      clearInterval(heartbeat);
      if (idleTimer.current) clearTimeout(idleTimer.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('mousemove', resetIdleTimer);
      window.removeEventListener('keydown', resetIdleTimer);
    };
  }, [adminInfo?.email, adminInfo?.name, adminInfo?.adminRole, adminInfo?.role]);
};
