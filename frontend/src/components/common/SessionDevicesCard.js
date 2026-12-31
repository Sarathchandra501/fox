import React, { useState, useEffect, useCallback } from 'react';
import { MonitorSmartphone, ShieldOff, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { formatDateTimeIST } from '../../utils/formatters';

const SessionDevicesCard = () => {
  const [sessions, setSessions] = useState([]);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/auth/sessions');
      setSessions(res.data?.data?.sessions || []);
      setDevices(res.data?.data?.devices || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load active sessions and trusted devices.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleRevokeDevice = async (deviceId) => {
    setBusyId(deviceId);
    setMessage('');
    setError('');
    try {
      await api.post('/auth/devices/revoke', { deviceId });
      setMessage('Trusted device revoked. OTP verification will be required next time it signs in.');
      await loadSessions();
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to revoke trusted device.');
    } finally {
      setBusyId('');
    }
  };

  const handleRevokeAll = async () => {
    setBusyId('ALL');
    setMessage('');
    setError('');
    try {
      await api.post('/auth/sessions/revoke-all');
      setMessage('All active sessions and trusted devices have been revoked.');
      window.dispatchEvent(new CustomEvent('digifox:auth-expired'));
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to revoke all sessions right now.');
    } finally {
      setBusyId('');
    }
  };

  const activeDevices = devices.filter((d) => !d.isRevoked);
  const activeSessions = sessions.filter((s) => !s.isRevoked);

  return (
    <div className="bg-[#071c30]/85 rounded-2xl border border-white/10 p-5 sm:p-6 space-y-4 text-slate-100 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#C68A2B]/15 border border-[#C68A2B]/35 flex items-center justify-center text-[#e0a648]">
            <MonitorSmartphone className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Active Sessions &amp; Trusted Devices</h3>
            <p className="text-[11px] text-slate-400">
              Review devices signed in to your account and revoke trust at any time.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadSessions}
            disabled={loading}
            className="h-8 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleRevokeAll}
            disabled={busyId === 'ALL'}
            className="h-8 px-3 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-[11px] font-bold text-rose-200 inline-flex items-center gap-1 disabled:opacity-50"
          >
            <ShieldOff className="w-3 h-3" />
            <span>{busyId === 'ALL' ? 'Revoking...' : 'Sign out all devices'}</span>
          </button>
        </div>
      </div>

      {message && (
        <div role="status" className="rounded-lg bg-emerald-500/15 border border-emerald-400/30 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg bg-rose-500/15 border border-rose-400/30 px-3 py-2 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="h-16 rounded-xl bg-white/[0.04] animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Active Sessions ({activeSessions.length})
            </div>
            {activeSessions.length === 0 ? (
              <p className="text-slate-400">No active sessions returned.</p>
            ) : (
              activeSessions.map((s) => (
                <div key={s.sessionId} className="rounded-xl bg-[#041221]/80 border border-white/10 p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-white truncate">{s.ipAddress || 'IP unknown'}</span>
                    {s.current && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                        Current
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{s.userAgent || 'Browser session'}</div>
                  <div className="text-[10px] text-slate-500">Last active: {formatDateTimeIST(s.lastSeenAt)}</div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Trusted Devices ({activeDevices.length})
            </div>
            {activeDevices.length === 0 ? (
              <p className="text-slate-400">No trusted devices recorded yet.</p>
            ) : (
              activeDevices.map((d) => (
                <div key={d.deviceId} className="rounded-xl bg-[#041221]/80 border border-white/10 p-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="font-mono text-[11px] text-white truncate">{d.ipAddress || 'Trusted browser'}</div>
                    <div className="text-[11px] text-slate-400 truncate">{d.userAgent || 'Browser device'}</div>
                    <div className="text-[10px] text-slate-500">Last used: {formatDateTimeIST(d.lastUsedAt)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRevokeDevice(d.deviceId)}
                    disabled={busyId === d.deviceId}
                    className="shrink-0 px-2.5 py-1 rounded bg-white/10 hover:bg-rose-500/25 border border-white/15 text-[10px] font-semibold text-slate-200 hover:text-rose-200 transition disabled:opacity-50"
                  >
                    {busyId === d.deviceId ? '...' : 'Revoke'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionDevicesCard;
