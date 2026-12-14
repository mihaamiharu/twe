import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  LogOut,
  Wallet,
  X,
} from 'lucide-react';
import { apiFetch, formatRupiah } from '../api';
import { useAuth } from '../auth-context';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    user,
    sandboxId,
    notifications,
    unreadCount,
    toast,
    clearToast,
    refreshNotifications,
    logout,
  } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busyNotifId, setBusyNotifId] = useState<string | null>(null);

  const actionsRef = useRef<HTMLDivElement | null>(null);

  // Close popovers on route change
  useEffect(() => {
    setBellOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  // Close popovers on outside click or Escape
  useEffect(() => {
    if (!bellOpen && !menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (actionsRef.current && !actionsRef.current.contains(event.target as Node)) {
        setBellOpen(false);
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setBellOpen(false);
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [bellOpen, menuOpen]);

  const handleLogout = () => {
    setMenuOpen(false);
    setBellOpen(false);
    logout();
    navigate('/login');
  };

  const handleMarkNotifRead = async (id: string) => {
    setBusyNotifId(id);
    try {
      await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
      await refreshNotifications();
    } finally {
      setBusyNotifId(null);
    }
  };

  const recentNotifications = notifications.slice(0, 5);

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <div className="brand-group">
            <Link to="/spaces" className="brand">
              <span className="brand-icon" aria-hidden="true">
                <Building2 size={18} />
              </span>
              <span>TWE Space</span>
              <span className="brand-tag">Labs</span>
            </Link>
            {sandboxId ? <span className="sandbox-pill">Sandbox: {sandboxId}</span> : null}
          </div>

          <nav className="main-nav" aria-label="Navigasi utama">
            <Link
              to="/spaces"
              aria-current={location.pathname === '/spaces' ? 'page' : undefined}
            >
              Daftar Ruang
            </Link>
            {user?.role === 'MEMBER' ? (
              <Link
                to="/bookings"
                aria-current={location.pathname === '/bookings' ? 'page' : undefined}
              >
                Booking Saya
              </Link>
            ) : null}
            {user?.role === 'APPROVER' ? (
              <Link
                to="/approvals"
                aria-current={location.pathname === '/approvals' ? 'page' : undefined}
              >
                Approval
              </Link>
            ) : null}
            <a href="/docs">API Docs</a>
          </nav>

          <div className="header-actions" ref={actionsRef}>
            {user ? (
              <>
                {user.role === 'MEMBER' ? (
                  <Link to="/bookings" className="wallet-pill">
                    <Wallet size={15} aria-hidden="true" />
                    <span>{formatRupiah(user.walletBalance)}</span>
                  </Link>
                ) : null}

                <div className="popover-anchor">
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Notifikasi"
                    aria-expanded={bellOpen}
                    onClick={() => {
                      const next = !bellOpen;
                      setBellOpen(next);
                      setMenuOpen(false);
                      if (next) {
                        void refreshNotifications();
                      }
                    }}
                  >
                    <Bell size={18} aria-hidden="true" />
                    {unreadCount > 0 ? <span className="bell-badge">{unreadCount}</span> : null}
                  </button>

                  {bellOpen ? (
                    <div className="popover-menu" role="region" aria-label="Notifikasi terbaru">
                      <div className="popover-header">
                        <strong>Notifikasi</strong>
                        <span className="sandbox-pill">{unreadCount} belum dibaca</span>
                      </div>

                      {recentNotifications.length === 0 ? (
                        <p className="muted" style={{ margin: '12px 0', textAlign: 'center' }}>
                          Belum ada notifikasi baru.
                        </p>
                      ) : (
                        recentNotifications.map((notif) => (
                          <div
                            key={notif.id}
                            className={`notification-item${notif.isRead ? '' : ' unread'}`}
                          >
                            <div className="space-header">
                              <strong style={{ fontSize: 13 }}>{notif.title}</strong>
                              <span className="muted" style={{ fontSize: 11 }}>
                                {notif.isRead ? 'Sudah dibaca' : 'Baru'}
                              </span>
                            </div>
                            <p style={{ margin: '4px 0 8px', fontSize: 12 }}>{notif.message}</p>
                            {!notif.isRead ? (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={busyNotifId === notif.id}
                                onClick={() => void handleMarkNotifRead(notif.id)}
                              >
                                Tandai dibaca
                              </button>
                            ) : null}
                          </div>
                        ))
                      )}

                      {user.role === 'MEMBER' ? (
                        <div className="popover-footer">
                          <Link to="/bookings" onClick={() => setBellOpen(false)}>
                            Lihat semua
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <div className="popover-anchor">
                  <button
                    type="button"
                    className="avatar-btn"
                    aria-expanded={menuOpen}
                    onClick={() => {
                      setMenuOpen((prev) => !prev);
                      setBellOpen(false);
                    }}
                  >
                    <span className="avatar-circle" aria-hidden="true">
                      {getInitials(user.name)}
                    </span>
                    <span>{user.name}</span>
                    <ChevronDown size={15} aria-hidden="true" />
                  </button>

                  {menuOpen ? (
                    <div className="popover-menu popover-menu--sm">
                      <div style={{ marginBottom: 10 }}>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{user.name}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {user.email}
                        </div>
                        <span className="sandbox-pill" style={{ display: 'inline-block', marginTop: 6 }}>
                          {user.role === 'APPROVER' ? 'Approver' : 'Member'}
                        </span>
                      </div>

                      <div className="popover-footer" style={{ textAlign: 'left' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm btn-full"
                          onClick={handleLogout}
                        >
                          <LogOut size={14} aria-hidden="true" />
                          Keluar
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </>
            ) : (
              <div className="btn-row">
                <Link to="/login" className="btn btn-secondary btn-sm">
                  Masuk
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="page-container">{children}</main>

      {toast ? (
        <div className="toast-container">
          <div role="status" className="toast">
            <CheckCircle2 size={18} color="#2dd4bf" aria-hidden="true" />
            <span style={{ flex: 1 }}>{toast.message}</span>
            <button
              type="button"
              className="toast-close"
              aria-label="Tutup notifikasi"
              onClick={clearToast}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
