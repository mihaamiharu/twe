import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AlertCircle, Bell, Calendar, Users } from 'lucide-react';
import {
  apiFetch,
  formatApiErrorMessage,
  formatRupiah,
  type BookingItem,
  type BookingStatus,
  type NotificationItem,
} from '../api';
import { useAuth } from '../auth-context';
import { Modal } from '../components/Modal';
import { SpaceThumbnail } from '../components/SpaceThumbnail';

type FilterTab = 'ALL' | BookingStatus;

const STATUS_TABS: readonly { key: FilterTab; label: string }[] = [
  { key: 'ALL', label: 'Semua' },
  { key: 'PENDING_APPROVAL', label: 'Menunggu Approval' },
  { key: 'CONFIRMED', label: 'Terkonfirmasi' },
  { key: 'REJECTED', label: 'Ditolak' },
  { key: 'CANCELLED', label: 'Dibatalkan' },
];

export function BookingsPage() {
  const { user, loading: authLoading, refreshUser, refreshNotifications, showToast } = useAuth();

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [busyNotificationId, setBusyNotificationId] = useState<string | null>(null);

  const loadData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const [bookingsRes, notifRes] = await Promise.all([
        apiFetch<{ items: BookingItem[] }>('/bookings'),
        apiFetch<{ items: NotificationItem[]; unreadCount: number }>('/notifications'),
      ]);
      setBookings(bookingsRes.items);
      setNotifications(notifRes.items);
      setUnreadCount(notifRes.unreadCount);
    } catch (err) {
      setError(formatApiErrorMessage(err, 'Gagal memuat daftar booking dan notifikasi.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!authLoading && userId) {
      void refreshUser();
      void loadData(true);
    }
  }, [authLoading, userId, refreshUser, loadData]);

  const tabCounts = useMemo(() => {
    const counts: Record<FilterTab, number> = {
      ALL: bookings.length,
      PENDING_APPROVAL: 0,
      CONFIRMED: 0,
      REJECTED: 0,
      CANCELLED: 0,
    };
    for (const item of bookings) {
      counts[item.status] += 1;
    }
    return counts;
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (activeTab === 'ALL') return bookings;
    return bookings.filter((b) => b.status === activeTab);
  }, [bookings, activeTab]);

  if (authLoading) {
    return <p className="empty-state">Memuat sesi...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const usedVoucher = Boolean(cancelTarget.voucherCode);
    setError(null);
    setCancelling(true);
    try {
      await apiFetch<BookingItem>(`/bookings/${cancelTarget.id}/cancel`, { method: 'POST' });
      setCancelTarget(null);
      await Promise.all([refreshUser(), refreshNotifications(), loadData()]);
      showToast(
        usedVoucher
          ? 'Booking dibatalkan. Saldo dan kuota voucher sudah dikembalikan.'
          : 'Booking dibatalkan. Saldo sudah dikembalikan ke akunmu.',
      );
    } catch (err) {
      setError(formatApiErrorMessage(err, 'Gagal membatalkan booking.'));
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const handleMarkRead = async (notificationId: string) => {
    setError(null);
    setBusyNotificationId(notificationId);
    try {
      await apiFetch<NotificationItem>(`/notifications/${notificationId}/read`, {
        method: 'PATCH',
      });
      await Promise.all([loadData(), refreshNotifications()]);
    } catch (err) {
      setError(formatApiErrorMessage(err, 'Gagal menandai notifikasi sebagai dibaca.'));
    } finally {
      setBusyNotificationId(null);
    }
  };

  const activeBookingsCount = tabCounts.PENDING_APPROVAL + tabCounts.CONFIRMED;

  return (
    <div>
      <div className="page-header">
        <h1>Booking Saya</h1>
        <p className="page-subtitle">
          Cek sisa saldo, pantau status booking, dan lihat update notifikasi kamu di sini.
        </p>
      </div>

      <div className="kpi-grid" aria-label="Ringkasan akun">
        <div className="kpi-card">
          <div className="kpi-label">Saldo Wallet</div>
          <div className="kpi-value kpi-value--primary">{formatRupiah(user.walletBalance)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Booking Aktif</div>
          <div className="kpi-value">{activeBookingsCount}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Menunggu Approval</div>
          <div className="kpi-value">{tabCounts.PENDING_APPROVAL}</div>
        </div>
      </div>

      {error ? (
        <div role="alert" className="alert">
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      ) : null}

      {loading ? (
        <p className="empty-state">Memuat daftar booking...</p>
      ) : (
        <div className="grid-two">
          <section aria-label="Daftar Booking">
            <div className="tabs-bar" role="tablist" aria-label="Filter status booking">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.key}
                  className="tab-btn"
                  onClick={() => setActiveTab(tab.key)}
                >
                  <span>{tab.label}</span>
                  <span className="tab-count">{tabCounts[tab.key]}</span>
                </button>
              ))}
            </div>

            {filteredBookings.length === 0 ? (
              <p className="empty-state">
                {bookings.length === 0
                  ? 'Belum ada booking.'
                  : 'Belum ada booking di kategori ini.'}
              </p>
            ) : (
              filteredBookings.map((booking) => {
                const canCancel =
                  user.role === 'MEMBER' &&
                  (booking.status === 'PENDING_APPROVAL' || booking.status === 'CONFIRMED');
                return (
                  <article key={booking.id} className="card">
                    <div className="booking-card-row">
                      <SpaceThumbnail
                        spaceId={booking.spaceId}
                        city={booking.spaceCity}
                        compact
                      />

                      <div style={{ flex: 1 }}>
                        <div className="space-header">
                          <div>
                            <h3>{booking.spaceName}</h3>
                            <div className="muted" style={{ fontSize: 13 }}>
                              {booking.spaceCity} ·{' '}
                              <Calendar
                                size={12}
                                aria-hidden="true"
                                style={{ verticalAlign: '-1px', marginRight: 3 }}
                              />
                              <span className="tabular">
                                {booking.date} ({booking.startTime}–{booking.endTime})
                              </span>{' '}
                              ·{' '}
                              <Users
                                size={12}
                                aria-hidden="true"
                                style={{ verticalAlign: '-1px', marginRight: 3 }}
                              />
                              {booking.attendees} peserta
                            </div>
                          </div>
                          <span className={`badge badge-${booking.status}`}>{booking.status}</span>
                        </div>

                        <div style={{ marginTop: 10, fontSize: 13 }}>
                          <span className="muted">
                            Subtotal: <span className="tabular">{formatRupiah(booking.subtotal)}</span>
                            {booking.discount > 0
                              ? ` · Diskon (${booking.voucherCode}): -${formatRupiah(booking.discount)}`
                              : ''}
                          </span>
                          <div style={{ marginTop: 2 }}>
                            Total Bayar:{' '}
                            <strong className="price">{formatRupiah(booking.totalAmount)}</strong>
                          </div>
                        </div>

                        {booking.status === 'REJECTED' && booking.rejectionReason ? (
                          <div className="rejection-box">
                            <strong>Alasan penolakan:</strong> {booking.rejectionReason}
                          </div>
                        ) : null}

                        {canCancel ? (
                          <div className="btn-row" style={{ marginTop: 12 }}>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              onClick={() => setCancelTarget(booking)}
                            >
                              Batalkan
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </section>

          <section className="card" aria-label="Notifikasi">
            <div className="space-header" style={{ marginBottom: 14, alignItems: 'center' }}>
              <h2 style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Bell size={18} aria-hidden="true" />
                Notifikasi
              </h2>
              <span className="sandbox-pill">{unreadCount} belum dibaca</span>
            </div>

            {notifications.length === 0 ? (
              <p className="empty-state">Belum ada notifikasi.</p>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`notification-item${notif.isRead ? '' : ' unread'}`}
                >
                  <div className="space-header">
                    <strong style={{ fontSize: 14 }}>{notif.title}</strong>
                    <span className="muted" style={{ fontSize: 12 }}>
                      {notif.isRead ? 'Sudah dibaca' : 'Baru'}
                    </span>
                  </div>
                  <p style={{ margin: '6px 0 10px', fontSize: 13 }}>{notif.message}</p>
                  {!notif.isRead ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busyNotificationId === notif.id}
                      onClick={() => void handleMarkRead(notif.id)}
                    >
                      Tandai dibaca
                    </button>
                  ) : null}
                </div>
              ))
            )}
          </section>
        </div>
      )}

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => {
          if (!cancelling) setCancelTarget(null);
        }}
        title="Batalkan booking ini?"
        subtitle={
          cancelTarget
            ? `${cancelTarget.spaceName} · ${cancelTarget.date} (${cancelTarget.startTime}–${cancelTarget.endTime})`
            : undefined
        }
      >
        {cancelTarget ? (
          <div>
            <p style={{ marginTop: 0, fontSize: 14 }}>
              Yakin mau membatalkan booking ini? Saldo{' '}
              <strong className="price">{formatRupiah(cancelTarget.totalAmount)}</strong>
              {cancelTarget.voucherCode ? ` dan kuota voucher ${cancelTarget.voucherCode}` : ''}{' '}
              bakal langsung dikembalikan ke akunmu.
            </p>

            <div className="btn-row" style={{ justifyContent: 'flex-end', marginTop: 20 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
              >
                Kembali
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={cancelling}
                onClick={() => void handleConfirmCancel()}
              >
                {cancelling ? 'Membatalkan...' : 'Ya, Batalkan'}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
