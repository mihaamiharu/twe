import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AlertCircle, Check, Eye, Search, XCircle } from 'lucide-react';
import {
  apiFetch,
  formatApiErrorMessage,
  formatDateTime,
  formatRupiah,
  type BookingItem,
} from '../api';
import { useAuth } from '../auth-context';
import { Modal } from '../components/Modal';

type ApprovalTab = 'PENDING' | 'HISTORY';

export function ApprovalsPage() {
  const { user, loading: authLoading, refreshNotifications, showToast } = useAuth();

  const [allBookings, setAllBookings] = useState<BookingItem[]>([]);
  const [activeTab, setActiveTab] = useState<ApprovalTab>('PENDING');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Detail modal state
  const [detailTarget, setDetailTarget] = useState<BookingItem | null>(null);

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState<BookingItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectModalError, setRejectModalError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);

  const loadBookings = useCallback(async (queryText: string, showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError(null);
    const trimmed = queryText.trim();
    const url = trimmed ? `/bookings?q=${encodeURIComponent(trimmed)}` : '/bookings';
    try {
      const data = await apiFetch<{ items: BookingItem[] }>(url);
      setAllBookings(Array.isArray(data?.items) ? data.items : []);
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
      void loadBookings('', true);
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

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setActiveSearch(trimmed);
    void loadBookings(trimmed, true);
  };

  const handleResetSearch = () => {
    setSearchQuery('');
    setActiveSearch('');
    void loadBookings('', true);
  };

  const handleApprove = async (bookingId: string) => {
    setError(null);
    setBusyId(bookingId);
    try {
      await apiFetch<BookingItem>(`/bookings/${bookingId}/approve`, { method: 'POST' });
      await Promise.all([loadBookings(activeSearch), refreshNotifications()]);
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
      await Promise.all([loadBookings(activeSearch), refreshNotifications()]);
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

      <section className="card" aria-label="Pencarian pengajuan" style={{ marginBottom: 20 }}>
        <form onSubmit={handleSearchSubmit} className="approval-search-form" noValidate>
          <div className="form-group" style={{ marginBottom: 0, flex: '1 1 280px' }}>
            <label htmlFor="approval-search">Cari Pengajuan</label>
            <input
              id="approval-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode booking, ruang, nama pemesan, atau keperluan..."
            />
          </div>
          <div className="btn-row">
            <button type="submit" className="btn btn-primary">
              <Search size={15} aria-hidden="true" />
              Cari
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleResetSearch}>
              Reset
            </button>
          </div>
        </form>
      </section>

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
          {activeSearch
            ? 'Tidak ada pengajuan yang cocok dengan pencarian.'
            : activeTab === 'PENDING'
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
                    {booking.bookingCode ? (
                      <div style={{ marginBottom: 4 }}>
                        <span className="booking-code-pill tabular">{booking.bookingCode}</span>
                      </div>
                    ) : null}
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
                    {booking.purpose ? (
                      <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                        Keperluan: {booking.purpose}
                      </div>
                    ) : null}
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
                    <div className="btn-row">
                      {activeTab === 'PENDING' ? (
                        <>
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
                        </>
                      ) : null}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setDetailTarget(booking)}
                      >
                        <Eye size={14} aria-hidden="true" />
                        Detail
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="Detail Pengajuan Booking"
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
                <span className="muted">Pemesan</span>
                <strong>
                  {detailTarget.userName} ({detailTarget.userEmail})
                </strong>
              </div>
              <div className="summary-row">
                <span className="muted">Ruang</span>
                <span>
                  {detailTarget.spaceName} ({detailTarget.spaceCity})
                </span>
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
                <span className="muted">Diajukan pada</span>
                <span className="tabular">{formatDateTime(detailTarget.createdAt)}</span>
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
              {rejectTarget.bookingCode ? (
                <div className="summary-row">
                  <span className="muted">Kode Booking</span>
                  <strong className="tabular">{rejectTarget.bookingCode}</strong>
                </div>
              ) : null}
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
