import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, Tag, X } from 'lucide-react';
import {
  ApiError,
  apiFetch,
  formatApiErrorMessage,
  formatRupiah,
  type BookingItem,
  type SpaceItem,
  type VoucherPreviewResponse,
} from '../api';
import { useAuth } from '../auth-context';
import { Modal } from './Modal';
import { SpaceThumbnail } from './SpaceThumbnail';

const DURATION_CHIPS = [1, 2, 3, 4] as const;

export function getDefaultBookingDate(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const y = tomorrow.getFullYear();
  const m = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const d = String(tomorrow.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function estimateHours(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if (
    sh === undefined ||
    sm === undefined ||
    eh === undefined ||
    em === undefined ||
    Number.isNaN(sh) ||
    Number.isNaN(sm) ||
    Number.isNaN(eh) ||
    Number.isNaN(em)
  ) {
    return 0;
  }
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff / 60 : 0;
}

function addHoursToTime(startTime: string, hours: number): string {
  const [sh, sm] = startTime.split(':').map(Number);
  const baseMinutes =
    sh !== undefined && sm !== undefined && !Number.isNaN(sh) && !Number.isNaN(sm)
      ? sh * 60 + sm
      : 9 * 60;
  const target = Math.min(23 * 60 + 59, baseMinutes + hours * 60);
  const hh = String(Math.floor(target / 60)).padStart(2, '0');
  const mm = String(target % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

interface BookingDrawerProps {
  space: SpaceItem | null;
  initialDate?: string;
  onClose: () => void;
  onBookingCreated?: (booking: BookingItem) => Promise<void> | void;
}

export function BookingDrawer({
  space,
  initialDate,
  onClose,
  onBookingCreated,
}: BookingDrawerProps) {
  const { user, refreshUser, refreshNotifications } = useAuth();
  const navigate = useNavigate();

  const [bookingDate, setBookingDate] = useState(() => initialDate || getDefaultBookingDate());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [attendees, setAttendees] = useState('2');
  const [purpose, setPurpose] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherPreview, setVoucherPreview] = useState<VoucherPreviewResponse | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [applyingVoucher, setApplyingVoucher] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<BookingItem | null>(null);

  const spaceId = space?.id ?? null;
  const spaceCapacity = space?.capacity ?? 2;

  useEffect(() => {
    if (!spaceId) return;
    setBookingDate(initialDate || getDefaultBookingDate());
    setStartTime('09:00');
    setEndTime('11:00');
    setAttendees(String(Math.min(2, spaceCapacity)));
    setPurpose('');
    setVoucherCode('');
    setVoucherPreview(null);
    setVoucherError(null);
    setApplyingVoucher(false);
    setSubmitting(false);
    setBookingError(null);
    setCreatedBooking(null);
  }, [spaceId, spaceCapacity, initialDate]);

  const estimatedHours = useMemo(() => estimateHours(startTime, endTime), [startTime, endTime]);

  const estimatedSubtotal = useMemo(() => {
    if (!space) return 0;
    return Math.round(estimatedHours * space.hourlyRate);
  }, [space, estimatedHours]);

  const effectiveHours = voucherPreview ? voucherPreview.hours : estimatedHours;
  const effectiveSubtotal = voucherPreview ? voucherPreview.subtotal : estimatedSubtotal;
  const effectiveDiscount = voucherPreview ? voucherPreview.discount : 0;
  const effectiveTotal = voucherPreview ? voucherPreview.totalAmount : estimatedSubtotal;
  const requiresApproval = voucherPreview
    ? voucherPreview.requiresApproval
    : effectiveTotal >= 500_000;

  const handleClose = () => {
    if (submitting) return;
    setBookingError(null);
    setVoucherError(null);
    setCreatedBooking(null);
    onClose();
  };

  const handleApplyVoucher = async () => {
    if (!space) return;
    const cleanCode = voucherCode.trim();
    setBookingError(null);
    setVoucherError(null);

    if (!cleanCode) {
      setVoucherPreview(null);
      setVoucherError('Masukkan kode voucher terlebih dahulu.');
      return;
    }

    setApplyingVoucher(true);
    try {
      const preview = await apiFetch<VoucherPreviewResponse>('/vouchers/preview', {
        method: 'POST',
        body: {
          spaceId: space.id,
          startTime,
          endTime,
          voucherCode: cleanCode,
        },
      });
      setVoucherPreview(preview);
    } catch (err) {
      setVoucherPreview(null);
      setVoucherError(formatApiErrorMessage(err, 'Voucher tidak valid atau tidak dapat diterapkan.'));
    } finally {
      setApplyingVoucher(false);
    }
  };

  const handleRemoveVoucher = () => {
    setVoucherCode('');
    setVoucherPreview(null);
    setVoucherError(null);
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!space) return;

    setBookingError(null);
    setVoucherError(null);
    setCreatedBooking(null);

    if (!user) {
      setBookingError('Masuk dulu pakai akun Member sebelum booking ruang ya.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        spaceId: space.id,
        date: bookingDate,
        startTime,
        endTime,
        attendees: Number(attendees),
      };
      if (purpose.trim()) {
        payload.purpose = purpose.trim();
      }
      if (voucherCode.trim()) {
        payload.voucherCode = voucherCode.trim();
      }

      const booking = await apiFetch<BookingItem>('/bookings', {
        method: 'POST',
        body: payload,
      });

      setCreatedBooking(booking);
      setVoucherCode('');
      setVoucherPreview(null);
      setPurpose('');
      await Promise.all([refreshUser(), refreshNotifications(), onBookingCreated?.(booking)]);
    } catch (err) {
      if (err instanceof ApiError && err.status >= 500) {
        setBookingError(
          'Booking belum bisa diproses karena server sedang bermasalah. Coba lagi ya.',
        );
      } else {
        setBookingError(formatApiErrorMessage(err, 'Gagal membuat booking.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(space)}
      onClose={handleClose}
      variant="drawer"
      title={createdBooking ? 'Booking Berhasil!' : (space?.name ?? 'Buat Booking')}
      subtitle={space ? `${space.city} · Maks. ${space.capacity} orang` : undefined}
    >
      {space ? (
        createdBooking ? (
          <div className="receipt-box">
            <CheckCircle2
              size={44}
              color="#0f766e"
              aria-hidden="true"
              style={{ marginBottom: 10 }}
            />
            <div role="status" className="status-banner" style={{ textAlign: 'left' }}>
              <div>
                <strong>Booking berhasil dibuat!</strong> Status:{' '}
                <span className={`badge badge-${createdBooking.status}`}>
                  {createdBooking.status}
                </span>
              </div>
            </div>

            <div className="receipt-details">
              {createdBooking.bookingCode ? (
                <div className="summary-row">
                  <span className="muted">Kode Booking</span>
                  <strong className="tabular">{createdBooking.bookingCode}</strong>
                </div>
              ) : null}
              <div className="summary-row">
                <span className="muted">Ruang</span>
                <strong>{createdBooking.spaceName}</strong>
              </div>
              <div className="summary-row">
                <span className="muted">Jadwal</span>
                <span className="tabular">
                  {createdBooking.date} · {createdBooking.startTime}–{createdBooking.endTime}
                </span>
              </div>
              <div className="summary-row">
                <span className="muted">Peserta</span>
                <span>{createdBooking.attendees} orang</span>
              </div>
              {createdBooking.purpose ? (
                <div className="summary-row">
                  <span className="muted">Keperluan</span>
                  <span>{createdBooking.purpose}</span>
                </div>
              ) : null}
              <div className="summary-row">
                <span className="muted">Subtotal</span>
                <span className="tabular">{formatRupiah(createdBooking.subtotal)}</span>
              </div>
              {createdBooking.discount > 0 ? (
                <div className="summary-row">
                  <span className="muted">Diskon ({createdBooking.voucherCode})</span>
                  <span className="tabular" style={{ color: 'var(--success)' }}>
                    -{formatRupiah(createdBooking.discount)}
                  </span>
                </div>
              ) : null}
              <div
                className="summary-row"
                style={{ borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 8 }}
              >
                <strong>Total Bayar</strong>
                <strong className="price">{formatRupiah(createdBooking.totalAmount)}</strong>
              </div>
            </div>

            <div className="btn-row" style={{ justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  handleClose();
                  navigate('/bookings');
                }}
              >
                Lihat Booking Saya
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleClose}>
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="drawer-space-preview">
              <SpaceThumbnail space={space} compact />
              <div>
                <div style={{ fontWeight: 700 }}>{space.name}</div>
                <div className="muted" style={{ fontSize: 12 }}>
                  {space.address}
                </div>
                <div className="price" style={{ fontSize: 13, marginTop: 4 }}>
                  {formatRupiah(space.hourlyRate)} / jam
                </div>
              </div>
            </div>

            {!user ? (
              <div className="notice-amber" style={{ marginBottom: 14 }}>
                Kamu belum masuk. <Link to="/login">Masuk ke akun Anda</Link> pakai akun Member dulu
                ya buat booking ruang ini.
              </div>
            ) : null}

            {bookingError ? (
              <div role="alert" className="alert">
                <AlertCircle size={17} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{bookingError}</span>
              </div>
            ) : null}

            <form onSubmit={handleBookingSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="booking-date">Tanggal</label>
                <input
                  id="booking-date"
                  type="date"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                />
              </div>

              <div className="filter-grid" style={{ marginBottom: 10 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="booking-start">Jam Mulai</label>
                  <input
                    id="booking-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      setVoucherPreview(null);
                      setVoucherError(null);
                    }}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="booking-end">Jam Selesai</label>
                  <input
                    id="booking-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      setVoucherPreview(null);
                      setVoucherError(null);
                    }}
                  />
                </div>
              </div>

              <div className="duration-chips" role="group" aria-label="Pilih durasi cepat">
                {DURATION_CHIPS.map((hours) => (
                  <button
                    key={hours}
                    type="button"
                    className={`chip${estimatedHours === hours ? ' active' : ''}`}
                    onClick={() => {
                      setEndTime(addHoursToTime(startTime, hours));
                      setVoucherPreview(null);
                      setVoucherError(null);
                    }}
                  >
                    <Clock
                      size={12}
                      aria-hidden="true"
                      style={{ marginRight: 4, verticalAlign: '-1px' }}
                    />
                    {hours} Jam
                  </button>
                ))}
              </div>

              <div className="form-group">
                <label htmlFor="booking-attendees">Jumlah Peserta</label>
                <input
                  id="booking-attendees"
                  type="number"
                  min={1}
                  max={space.capacity}
                  value={attendees}
                  onChange={(e) => setAttendees(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="booking-purpose">Keperluan Meeting</label>
                <input
                  id="booking-purpose"
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Opsional, misal: Sprint Planning tim produk"
                />
              </div>

              <div className="form-group">
                <label htmlFor="booking-voucher">Kode Voucher</label>
                <div className="voucher-input-row">
                  <input
                    id="booking-voucher"
                    type="text"
                    value={voucherCode}
                    onChange={(e) => {
                      setVoucherCode(e.target.value);
                      setVoucherPreview(null);
                      setVoucherError(null);
                    }}
                    placeholder="Punya kode voucher? Misal: HEMAT20"
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={applyingVoucher || submitting}
                    onClick={() => void handleApplyVoucher()}
                  >
                    {applyingVoucher ? 'Menerapkan...' : 'Terapkan'}
                  </button>
                </div>

                {voucherError ? (
                  <div role="alert" className="alert voucher-alert">
                    <AlertCircle
                      size={16}
                      aria-hidden="true"
                      style={{ flexShrink: 0, marginTop: 2 }}
                    />
                    <span>{voucherError}</span>
                  </div>
                ) : null}

                {voucherPreview ? (
                  <div className="voucher-applied-banner">
                    <div className="voucher-applied-header">
                      <span className="voucher-applied-title">
                        <Tag size={14} aria-hidden="true" />
                        Voucher <strong>{voucherPreview.voucher.code}</strong> diterapkan
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={handleRemoveVoucher}
                      >
                        <X size={13} aria-hidden="true" />
                        Hapus
                      </button>
                    </div>
                    <div className="voucher-applied-pricing">
                      <div className="summary-row">
                        <span>Subtotal</span>
                        <s className="tabular">{formatRupiah(voucherPreview.subtotal)}</s>
                      </div>
                      <div className="summary-row">
                        <span>Diskon</span>
                        <strong className="tabular">-{formatRupiah(voucherPreview.discount)}</strong>
                      </div>
                      <div className="summary-row voucher-applied-total">
                        <strong>Total Bayar</strong>
                        <strong className="tabular">
                          {formatRupiah(voucherPreview.totalAmount)}
                        </strong>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="summary-box">
                <div className="summary-row">
                  <span>Durasi</span>
                  <strong className="tabular">{effectiveHours} jam</strong>
                </div>
                <div className="summary-row">
                  <span>Subtotal</span>
                  {voucherPreview ? (
                    <s className="muted tabular">{formatRupiah(effectiveSubtotal)}</s>
                  ) : (
                    <strong className="price">{formatRupiah(effectiveSubtotal)}</strong>
                  )}
                </div>
                {voucherPreview ? (
                  <>
                    <div className="summary-row">
                      <span className="muted">Diskon ({voucherPreview.voucher.code})</span>
                      <span className="tabular" style={{ color: 'var(--success)', fontWeight: 600 }}>
                        -{formatRupiah(effectiveDiscount)}
                      </span>
                    </div>
                    <div className="summary-row">
                      <strong>Total Bayar</strong>
                      <strong className="price">{formatRupiah(effectiveTotal)}</strong>
                    </div>
                  </>
                ) : null}
                {user && user.role === 'MEMBER' ? (
                  <div className="summary-row">
                    <span className="muted">Saldo kamu</span>
                    <span className="tabular">{formatRupiah(user.walletBalance)}</span>
                  </div>
                ) : null}

                {requiresApproval ? (
                  <div className="notice-amber">
                    Booking mulai Rp 500.000 butuh persetujuan Approver dulu (
                    <strong>PENDING_APPROVAL</strong>).
                  </div>
                ) : null}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={submitting}
              >
                {submitting ? 'Memproses...' : 'Buat Booking'}
              </button>
            </form>
          </div>
        )
      ) : null}
    </Modal>
  );
}
