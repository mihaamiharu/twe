import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AlertCircle, Check, XCircle } from 'lucide-react';
import { apiFetch, formatApiErrorMessage, formatRupiah, type BookingItem } from '../api';
import { useAuth } from '../auth-context';
import { Modal } from '../components/Modal';

type ApprovalTab = 'PENDING' | 'HISTORY';

export function ApprovalsPage() {
  const { user, loading: authLoading, refreshNotifications, showToast } = useAuth();

  const [allBookings, setAllBookings] = useState<BookingItem[]>([]);
  const [activeTab, setActiveTab] = useState<ApprovalTab>('PENDING');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState<BookingItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectModalError, setRejectModalError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);

  const loadBookings = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ items: BookingItem[] }>('/bookings');
      setAllBookings(data.items);
    } catch (err) {
      setError(formatApiErrorMessage(err, 'Gagal memuat antrean persetujuan.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const userId = user?.id ?? null;
  const userRole = user?.role ?? null;

  useEffect(() => {
    if (!authLoading && userId && userRole === 'APPROVER') {
      void loadBookings(true);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, userId, userRole, loadBookings]);

  const pendingList = useMemo(
    () => allBookings.filter((b) => b.status === 'PENDING_APPROVAL'),
    [allBookings],
  );

  const historyList = useMemo(
    () => allBookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'REJECTED'),
    [allBookings],
  );

  const pendingValue = useMemo(
    () => pendingList.reduce((acc, item) => acc + item.totalAmount, 0),
    [pendingList],
  );

  if (authLoading) {
    return <p className="empty-state">Memuat sesi...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'APPROVER') {
    return (
      <div>
        <div className="page-header">
          <h1>Dashboard Approver</h1>
        </div>
        <div role="alert" className="alert">
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>Akses ditolak. Halaman ini khusus untuk Approver.</span>
        </div>
        <Link to="/spaces" className="btn btn-secondary">
          Kembali ke Daftar Ruang
        </Link>
      </div>
    );
  }

  const handleApprove = async (bookingId: string) => {
    setError(null);
    setBusyId(bookingId);
    try {
      await apiFetch<BookingItem>(`/bookings/${bookingId}/approve`, { method: 'POST' });
      await Promise.all([loadBookings(), refreshNotifications()]);
      showToast('Booking disetujui (CONFIRMED).');
    } catch (err) {
      setError(formatApiErrorMessage(err, 'Gagal menyetujui booking.'));
    } finally {
      setBusyId(null);
    }
  };

  const openRejectModal = (booking: BookingItem) => {
    setRejectTarget(booking);
    setRejectReason('');
    setRejectModalError(null);
  };

  const closeRejectModal = () => {
    if (rejecting) return;
    setRejectTarget(null);
    setRejectReason('');
    setRejectModalError(null);
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;

    const cleanReason = rejectReason.trim();
    if (!cleanReason) {
      setRejectModalError('Alasan penolakan wajib diisi.');
      return;
    }

    const usedVoucher = Boolean(rejectTarget.voucherCode);
    setRejectModalError(null);
    setRejecting(true);
    try {
      await apiFetch<BookingItem>(`/bookings/${rejectTarget.id}/reject`, {
        method: 'POST',
        body: { reason: cleanReason },
      });
      setRejectTarget(null);
      setRejectReason('');
      await Promise.all([loadBookings(), refreshNotifications()]);
      showToast(
        usedVoucher
          ? 'Booking ditolak (REJECTED). Saldo, kuota voucher, dan slot sudah dikembalikan.'
          : 'Booking ditolak (REJECTED). Saldo dan slot sudah dikembalikan.',
      );
    } catch (err) {
      setRejectModalError(formatApiErrorMessage(err, 'Gagal menolak booking.'));
    } finally {
      setRejecting(false);
    }
  };

  const visibleRows = activeTab === 'PENDING' ? pendingList : historyList;

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard Approver</h1>
        <p className="page-subtitle">
          Cek pengajuan booking mulai Rp 500.000 yang butuh persetujuan, plus riwayat yang sudah
          diproses.
        </p>
      </div>

      <div className="kpi-grid" aria-label="Ringkasan persetujuan">
        <div className="kpi-card">
          <div className="kpi-label">Perlu Persetujuan</div>
          <div className="kpi-value kpi-value--primary">{pendingList.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Nominal Antrean</div>
          <div className="kpi-value">{formatRupiah(pendingValue)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Sudah Diproses</div>
          <div className="kpi-value">{historyList.length}</div>
        </div>
      </div>

      {error ? (
        <div role="alert" className="alert">
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="tabs-bar" role="tablist" aria-label="Tampilan daftar approval">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'PENDING'}
          className="tab-btn"
          onClick={() => setActiveTab('PENDING')}
        >
          <span>Perlu Persetujuan</span>
          <span className="tab-count">{pendingList.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'HISTORY'}
          className="tab-btn"
          onClick={() => setActiveTab('HISTORY')}
        >
          <span>Riwayat</span>
          <span className="tab-count">{historyList.length}</span>
        </button>
      </div>

      {loading ? (
        <p className="empty-state">Memuat antrean persetujuan...</p>
      ) : visibleRows.length === 0 ? (
        <p className="empty-state">
          {activeTab === 'PENDING'
            ? 'Belum ada booking yang menunggu persetujuan.'
            : 'Belum ada booking yang diproses.'}
        </p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Pemesan</th>
                <th>Ruang & Jadwal</th>
                <th>Total</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((booking) => (
                <tr key={booking.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{booking.userName}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {booking.userEmail}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{booking.spaceName}</div>
                    <div className="muted" style={{ fontSize: 13 }}>
                      {booking.spaceCity} ·{' '}
                      <span className="tabular">
                        {booking.date} ({booking.startTime}–{booking.endTime})
                      </span>
                    </div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {booking.attendees} peserta
                    </div>
                  </td>
                  <td>
                    <div className="price">{formatRupiah(booking.totalAmount)}</div>
                    {booking.voucherCode ? (
                      <div className="muted" style={{ fontSize: 12 }}>
                        Voucher {booking.voucherCode} (-{formatRupiah(booking.discount)})
                      </div>
                    ) : null}
                  </td>
                  <td>
                    <span className={`badge badge-${booking.status}`}>{booking.status}</span>
                    {booking.status === 'REJECTED' && booking.rejectionReason ? (
                      <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                        Alasan: {booking.rejectionReason}
                      </div>
                    ) : null}
                  </td>
                  <td>
                    {activeTab === 'PENDING' ? (
                      <div className="btn-row">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busyId === booking.id}
                          onClick={() => void handleApprove(booking.id)}
                        >
                          <Check size={14} aria-hidden="true" />
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          disabled={busyId === booking.id}
                          onClick={() => openRejectModal(booking)}
                        >
                          <XCircle size={14} aria-hidden="true" />
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="muted" style={{ fontSize: 12 }}>
                        Selesai
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(rejectTarget)}
        onClose={closeRejectModal}
        title="Tolak Booking"
        subtitle={
          rejectTarget
            ? `${rejectTarget.spaceName} · ${rejectTarget.userName}`
            : undefined
        }
      >
        {rejectTarget ? (
          <form onSubmit={handleConfirmReject} noValidate>
            <div className="summary-box">
              <div className="summary-row">
                <span className="muted">Jadwal</span>
                <span className="tabular">
                  {rejectTarget.date} ({rejectTarget.startTime}–{rejectTarget.endTime})
                </span>
              </div>
              <div className="summary-row">
                <span className="muted">Saldo yang dikembalikan</span>
                <strong className="price">{formatRupiah(rejectTarget.totalAmount)}</strong>
              </div>
            </div>

            {rejectModalError ? (
              <div role="alert" className="alert">
                <AlertCircle size={17} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{rejectModalError}</span>
              </div>
            ) : null}

            <div className="form-group">
              <label htmlFor="reject-reason-input">Alasan penolakan</label>
              <textarea
                id="reject-reason-input"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Jadwal bentrok acara kantor atau anggaran bulan ini sudah penuh"
              />
            </div>

            <div className="btn-row" style={{ justifyContent: 'flex-end', marginTop: 18 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={rejecting}
                onClick={closeRejectModal}
              >
                Batal
              </button>
              <button type="submit" className="btn btn-danger" disabled={rejecting}>
                {rejecting ? 'Memproses...' : 'Tolak Booking'}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
