import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Calendar,
  Eye,
  FileText,
  Users,
  Wallet,
} from 'lucide-react';
import {
  apiFetch,
  formatApiErrorMessage,
  formatDateTime,
  formatRupiah,
  type BookingItem,
  type BookingStatus,
  type NotificationItem,
  type WalletTransactionItem,
  type WalletTransactionsResponse,
  type WalletTransactionType,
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

const WALLET_TX_LABELS: Record<WalletTransactionType, string> = {
  INITIAL_CREDIT: 'Saldo Awal',
  BOOKING_DEBIT: 'Pembayaran Booking',
  BOOKING_REFUND_CANCEL: 'Refund Pembatalan',
  BOOKING_REFUND_REJECT: 'Refund Penolakan',
};

export function BookingsPage() {
  const { user, loading: authLoading, refreshUser, refreshNotifications, showToast } = useAuth();

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [walletTransactions, setWalletTransactions] = useState<WalletTransactionItem[]>([]);
  const [walletLedgerBalance, setWalletLedgerBalance] = useState<number | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailTarget, setDetailTarget] = useState<BookingItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [busyNotificationId, setBusyNotificationId] = useState<string | null>(null);

  const loadData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const [bookingsRes, notifRes, walletRes] = await Promise.all([
        apiFetch<{ items: BookingItem[] }>('/bookings'),
        apiFetch<{ items: NotificationItem[]; unreadCount: number }>('/notifications'),
        apiFetch<WalletTransactionsResponse>('/wallet/transactions'),
      ]);
      setBookings(Array.isArray(bookingsRes?.items) ? bookingsRes.items : []);
      setNotifications(Array.isArray(notifRes?.items) ? notifRes.items : []);
      setUnreadCount(typeof notifRes?.unreadCount === 'number' ? notifRes.unreadCount : 0);
      setWalletTransactions(Array.isArray(walletRes?.items) ? walletRes.items : []);
      setWalletLedgerBalance(typeof walletRes?.balance === 'number' ? walletRes.balance : null);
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
  const displayBalance = walletLedgerBalance ?? user.walletBalance;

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
        <>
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
                          space={{
                            id: booking.spaceId,
                            name: booking.spaceName,
                            city: booking.spaceCity,
                          }}
                          compact
                        />

                        <div style={{ flex: 1 }}>
                          <div className="space-header">
                            <div>
                              <div className="booking-title-row">
                                <h3>{booking.spaceName}</h3>
                                {booking.bookingCode ? (
                                  <span className="booking-code-pill tabular">
                                    {booking.bookingCode}
                                  </span>
                                ) : null}
                              </div>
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

                          {booking.purpose ? (
                            <div className="booking-purpose">
                              <FileText size={13} aria-hidden="true" />
                              <span>
                                <strong>Keperluan:</strong> {booking.purpose}
                              </span>
                            </div>
                          ) : null}

                          <div style={{ marginTop: 10, fontSize: 13 }}>
                            <span className="muted">
                              Subtotal:{' '}
                              <span className="tabular">{formatRupiah(booking.subtotal)}</span>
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

                          <div className="btn-row" style={{ marginTop: 12 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setDetailTarget(booking)}
                            >
                              <Eye size={14} aria-hidden="true" />
                              Detail
                            </button>
                            {canCancel ? (
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                onClick={() => setCancelTarget(booking)}
                              >
                                Batalkan
                              </button>
                            ) : null}
                          </div>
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

          <section className="card" aria-label="Riwayat Saldo" style={{ marginTop: 24 }}>
            <div className="space-header" style={{ marginBottom: 14, alignItems: 'center' }}>
              <h2 style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Wallet size={18} aria-hidden="true" />
                Riwayat Saldo
              </h2>
              <span className="sandbox-pill tabular">Saldo: {formatRupiah(displayBalance)}</span>
            </div>

            {walletTransactions.length === 0 ? (
              <p className="empty-state">Belum ada transaksi saldo.</p>
            ) : (
              <div className="ledger-list">
                {walletTransactions.map((tx) => {
                  const isCredit = tx.amount >= 0;
                  return (
                    <div key={tx.id} className="ledger-item">
                      <div className="ledger-main">
                        <div className="ledger-title-row">
                          <span className={`tx-badge tx-badge--${isCredit ? 'credit' : 'debit'}`}>
                            {isCredit ? (
                              <ArrowDownLeft size={12} aria-hidden="true" />
                            ) : (
                              <ArrowUpRight size={12} aria-hidden="true" />
                            )}
                            {WALLET_TX_LABELS[tx.type] ?? tx.type}
                          </span>
                          <span className="muted" style={{ fontSize: 12 }}>
                            {formatDateTime(tx.createdAt)}
                          </span>
                        </div>
                        <div className="ledger-desc">{tx.description}</div>
                      </div>

                      <div className="ledger-amounts">
                        <div
                          className={`tx-amount tabular ${
                            isCredit ? 'tx-amount--credit' : 'tx-amount--debit'
                          }`}
                        >
                          {isCredit
                            ? `+${formatRupiah(tx.amount)}`
                            : `-${formatRupiah(Math.abs(tx.amount))}`}
                        </div>
                        <div className="muted tabular" style={{ fontSize: 12 }}>
                          Saldo: {formatRupiah(tx.balanceAfter)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="Detail Booking"
        subtitle={
          detailTarget
            ? `${detailTarget.spaceName} · ${detailTarget.bookingCode || detailTarget.id}`
            : undefined
        }
      >
        {detailTarget ? (
          <div>
            <div className="summary-box">
              {detailTarget.bookingCode ? (
                <div className="summary-row">
                  <span className="muted">Kode Booking</span>
                  <strong className="tabular">{detailTarget.bookingCode}</strong>
                </div>
              ) : null}
              <div className="summary-row">
                <span className="muted">Status</span>
                <span className={`badge badge-${detailTarget.status}`}>{detailTarget.status}</span>
              </div>
              <div className="summary-row">
                <span className="muted">Ruang</span>
                <strong>
                  {detailTarget.spaceName} ({detailTarget.spaceCity})
                </strong>
              </div>
              <div className="summary-row">
                <span className="muted">Jadwal</span>
                <span className="tabular">
                  {detailTarget.date} ({detailTarget.startTime}–{detailTarget.endTime})
                </span>
              </div>
              <div className="summary-row">
                <span className="muted">Peserta</span>
                <span>{detailTarget.attendees} orang</span>
              </div>
              <div className="summary-row">
                <span className="muted">Keperluan</span>
                <span>{detailTarget.purpose || '—'}</span>
              </div>
              <div className="summary-row">
                <span className="muted">Subtotal</span>
                <span className="tabular">{formatRupiah(detailTarget.subtotal)}</span>
              </div>
              {detailTarget.discount > 0 ? (
                <div className="summary-row">
                  <span className="muted">Diskon ({detailTarget.voucherCode})</span>
                  <span className="tabular" style={{ color: 'var(--success)' }}>
                    -{formatRupiah(detailTarget.discount)}
                  </span>
                </div>
              ) : null}
              <div
                className="summary-row"
                style={{ borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 8 }}
              >
                <strong>Total Bayar</strong>
                <strong className="price">{formatRupiah(detailTarget.totalAmount)}</strong>
              </div>
              <div className="summary-row">
                <span className="muted">Dibuat pada</span>
                <span className="tabular">{formatDateTime(detailTarget.createdAt)}</span>
              </div>
              <div className="summary-row">
                <span className="muted">Diperbarui pada</span>
                <span className="tabular">{formatDateTime(detailTarget.updatedAt)}</span>
              </div>
            </div>

            {detailTarget.status === 'REJECTED' && detailTarget.rejectionReason ? (
              <div className="rejection-box" style={{ marginBottom: 16 }}>
                <strong>Alasan penolakan:</strong> {detailTarget.rejectionReason}
              </div>
            ) : null}

            <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setDetailTarget(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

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
