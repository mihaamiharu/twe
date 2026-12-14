import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  Users,
} from 'lucide-react';
import {
  ApiError,
  apiFetch,
  formatApiErrorMessage,
  formatRupiah,
  type BookingItem,
  type SpaceItem,
} from '../api';
import { useAuth } from '../auth-context';
import { Modal } from '../components/Modal';
import { SpaceThumbnail } from '../components/SpaceThumbnail';

const CITY_OPTIONS = [
  { label: 'Semua Kota', value: '' },
  { label: 'Jakarta', value: 'Jakarta' },
  { label: 'Bandung', value: 'Bandung' },
  { label: 'Yogyakarta', value: 'Yogyakarta' },
] as const;

const DURATION_CHIPS = [1, 2, 3, 4] as const;

function getDefaultBookingDate(): string {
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

export function SpacesPage() {
  const { user, refreshUser, refreshNotifications } = useAuth();
  const navigate = useNavigate();

  // Filter state
  const [city, setCity] = useState('');
  const [minCapacity, setMinCapacity] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [query, setQuery] = useState('');

  // Spaces list state
  const [spaces, setSpaces] = useState<SpaceItem[]>([]);
  const [loadingSpaces, setLoadingSpaces] = useState(true);
  const [spacesError, setSpacesError] = useState<string | null>(null);

  // Booking drawer state
  const [activeSpace, setActiveSpace] = useState<SpaceItem | null>(null);
  const [bookingDate, setBookingDate] = useState(() => getDefaultBookingDate());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [attendees, setAttendees] = useState('2');
  const [voucherCode, setVoucherCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<BookingItem | null>(null);

  const loadSpaces = useCallback(
    async (filters: { city: string; minCapacity: string; date: string; q: string }) => {
      setLoadingSpaces(true);
      setSpacesError(null);

      const params = new URLSearchParams();
      if (filters.city.trim()) params.set('city', filters.city.trim());
      if (filters.minCapacity.trim()) params.set('minCapacity', filters.minCapacity.trim());
      if (filters.date.trim()) params.set('date', filters.date.trim());
      if (filters.q.trim()) params.set('q', filters.q.trim());

      const qs = params.toString();
      const url = qs ? `/spaces?${qs}` : '/spaces';

      try {
        const data = await apiFetch<{ items: SpaceItem[] }>(url);
        const items = Array.isArray(data?.items) ? data.items : [];
        setSpaces(items);
      } catch (err) {
        setSpaces([]);
        if (err instanceof ApiError && err.status >= 500) {
          setSpacesError('Gagal memuat daftar ruang. Coba muat ulang sebentar lagi ya.');
        } else {
          setSpacesError(
            formatApiErrorMessage(
              err,
              'Gagal memuat daftar ruang. Coba muat ulang sebentar lagi ya.',
            ),
          );
        }
      } finally {
        setLoadingSpaces(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadSpaces({ city: '', minCapacity: '', date: '', q: '' });
  }, [loadSpaces]);

  const handleCityChip = (selectedCity: string) => {
    setCity(selectedCity);
    void loadSpaces({ city: selectedCity, minCapacity, date: filterDate, q: query });
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadSpaces({ city, minCapacity, date: filterDate, q: query });
  };

  const handleResetFilters = () => {
    setCity('');
    setMinCapacity('');
    setFilterDate('');
    setQuery('');
    void loadSpaces({ city: '', minCapacity: '', date: '', q: '' });
  };

  const openBookingDrawer = (space: SpaceItem) => {
    setActiveSpace(space);
    setBookingDate(filterDate || getDefaultBookingDate());
    setStartTime('09:00');
    setEndTime('11:00');
    setAttendees(String(Math.min(2, space.capacity)));
    setVoucherCode('');
    setBookingError(null);
    setCreatedBooking(null);
  };

  const closeBookingDrawer = () => {
    setActiveSpace(null);
    setBookingError(null);
    setCreatedBooking(null);
  };

  const estimatedHours = useMemo(() => estimateHours(startTime, endTime), [startTime, endTime]);

  const estimatedSubtotal = useMemo(() => {
    if (!activeSpace) return 0;
    return Math.round(estimatedHours * activeSpace.hourlyRate);
  }, [activeSpace, estimatedHours]);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSpace) return;

    setBookingError(null);
    setCreatedBooking(null);

    if (!user) {
      setBookingError('Masuk dulu pakai akun Member sebelum booking ruang ya.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        spaceId: activeSpace.id,
        date: bookingDate,
        startTime,
        endTime,
        attendees: Number(attendees),
      };
      if (voucherCode.trim()) {
        payload.voucherCode = voucherCode.trim();
      }

      const booking = await apiFetch<BookingItem>('/bookings', {
        method: 'POST',
        body: payload,
      });

      setCreatedBooking(booking);
      setVoucherCode('');
      await Promise.all([refreshUser(), refreshNotifications()]);
      if (filterDate) {
        void loadSpaces({ city, minCapacity, date: filterDate, q: query });
      }
    } catch (err) {
      if (err instanceof ApiError && err.status >= 500) {
        setBookingError('Booking belum bisa diproses karena server sedang bermasalah. Coba lagi ya.');
      } else {
        setBookingError(formatApiErrorMessage(err, 'Gagal membuat booking.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Cari Ruang Meeting</h1>
        <p className="page-subtitle">
          Pilih ruang sesuai kapasitas tim, cek slot yang kosong, lalu langsung booking.
        </p>
      </div>

      <div className="city-chips" role="group" aria-label="Filter cepat kota">
        {CITY_OPTIONS.map((opt) => (
          <button
            key={opt.label}
            type="button"
            className={`chip${city === opt.value ? ' active' : ''}`}
            onClick={() => handleCityChip(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <section className="card" aria-label="Filter ruang" style={{ marginBottom: 24 }}>
        <form onSubmit={handleFilterSubmit} noValidate>
          <div className="filter-grid">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="filter-city">Kota</label>
              <select id="filter-city" value={city} onChange={(e) => setCity(e.target.value)}>
                {CITY_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="filter-capacity">Min. Kapasitas</label>
              <input
                id="filter-capacity"
                type="number"
                min={1}
                value={minCapacity}
                onChange={(e) => setMinCapacity(e.target.value)}
                placeholder="Misal: 6"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="filter-date">Tanggal</label>
              <input
                id="filter-date"
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="filter-q">Kata Kunci</label>
              <input
                id="filter-q"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama ruang atau kota..."
              />
            </div>

            <div className="btn-row">
              <button type="submit" className="btn btn-primary">
                <Search size={15} aria-hidden="true" />
                Cari
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
                Reset
              </button>
            </div>
          </div>
        </form>
      </section>

      <section aria-label="Daftar ruang">
        <div className="space-header" style={{ marginBottom: 14, alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>Daftar Ruang ({spaces.length})</h2>
          {filterDate ? (
            <span className="sandbox-pill">
              <Calendar size={12} aria-hidden="true" style={{ verticalAlign: '-1px', marginRight: 4 }} />
              Slot · {filterDate}
            </span>
          ) : null}
        </div>

        {loadingSpaces ? (
          <div className="spaces-grid" aria-busy="true">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="skeleton-card">
                <div className="skeleton" style={{ height: 152, borderRadius: 0 }} />
                <div style={{ padding: '16px 18px 0' }}>
                  <div className="skeleton" style={{ height: 20, width: '65%', marginBottom: 10 }} />
                  <div className="skeleton" style={{ height: 14, width: '85%', marginBottom: 8 }} />
                  <div className="skeleton" style={{ height: 14, width: '45%', marginBottom: 16 }} />
                  <div className="skeleton" style={{ height: 36, width: '100%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : spacesError ? (
          <div className="card">
            <div role="alert" className="alert">
              <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{spacesError}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void loadSpaces({ city, minCapacity, date: filterDate, q: query })}
            >
              Coba Lagi
            </button>
          </div>
        ) : spaces.length === 0 ? (
          <div className="empty-state">
            <div role="status" style={{ fontWeight: 600, color: 'var(--text)', marginBottom: 10 }}>
              Belum ada ruang yang cocok dengan filter ini.
            </div>
            <p className="muted" style={{ margin: '0 0 14px' }}>
              Coba ganti kota, kurangi kapasitas, atau reset filter buat lihat semua ruang.
            </p>
            <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="spaces-grid">
            {spaces.map((space) => (
              <article key={space.id} className="space-card">
                <SpaceThumbnail spaceId={space.id} city={space.city} />

                <div className="space-card-body">
                  <div>
                    <h3>{space.name}</h3>
                    <div className="muted" style={{ fontSize: 13 }}>
                      <MapPin
                        size={13}
                        aria-hidden="true"
                        style={{ verticalAlign: '-2px', marginRight: 4 }}
                      />
                      {space.address}
                    </div>
                    <div className="muted" style={{ fontSize: 13, marginTop: 3 }}>
                      <Users
                        size={13}
                        aria-hidden="true"
                        style={{ verticalAlign: '-2px', marginRight: 4 }}
                      />
                      Maks. {space.capacity} orang
                    </div>
                  </div>

                  <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                    {space.description}
                  </p>

                  <ul className="tag-list">
                    {space.facilities.map((facility) => (
                      <li key={facility} className="tag">
                        {facility}
                      </li>
                    ))}
                  </ul>

                  {space.bookedSlots && space.bookedSlots.length > 0 ? (
                    <div className="slot-chips">
                      <span className="muted" style={{ fontSize: 12 }}>
                        Sudah terisi:
                      </span>
                      {space.bookedSlots.map((slot) => (
                        <span key={`${slot.startTime}-${slot.endTime}`} className="slot-chip">
                          {slot.startTime}–{slot.endTime}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="space-card-footer">
                    <div>
                      <div className="price">{formatRupiah(space.hourlyRate)}</div>
                      <div className="muted" style={{ fontSize: 11 }}>
                        per jam
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => openBookingDrawer(space)}
                    >
                      Pesan Ruang
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={Boolean(activeSpace)}
        onClose={closeBookingDrawer}
        variant="drawer"
        title={createdBooking ? 'Booking Berhasil!' : activeSpace?.name ?? 'Buat Booking'}
        subtitle={
          activeSpace ? `${activeSpace.city} · Maks. ${activeSpace.capacity} orang` : undefined
        }
      >
        {activeSpace ? (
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
                    closeBookingDrawer();
                    navigate('/bookings');
                  }}
                >
                  Lihat Booking Saya
                </button>
                <button type="button" className="btn btn-secondary" onClick={closeBookingDrawer}>
                  Tutup
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div
                style={{
                  display: 'flex',
                  gap: 12,
                  alignItems: 'center',
                  marginBottom: 16,
                  paddingBottom: 14,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <SpaceThumbnail spaceId={activeSpace.id} city={activeSpace.city} compact />
                <div>
                  <div style={{ fontWeight: 700 }}>{activeSpace.name}</div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {activeSpace.address}
                  </div>
                  <div className="price" style={{ fontSize: 13, marginTop: 4 }}>
                    {formatRupiah(activeSpace.hourlyRate)} / jam
                  </div>
                </div>
              </div>

              {!user ? (
                <div className="notice-amber" style={{ marginBottom: 14 }}>
                  Kamu belum masuk. <Link to="/login">Masuk</Link> pakai akun Member dulu ya buat
                  booking ruang ini.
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
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="booking-end">Jam Selesai</label>
                    <input
                      id="booking-end"
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </div>
                </div>

                <div className="duration-chips" role="group" aria-label="Pilih durasi cepat">
                  {DURATION_CHIPS.map((hours) => (
                    <button
                      key={hours}
                      type="button"
                      className={`chip${estimatedHours === hours ? ' active' : ''}`}
                      onClick={() => setEndTime(addHoursToTime(startTime, hours))}
                    >
                      <Clock size={12} aria-hidden="true" style={{ marginRight: 4, verticalAlign: '-1px' }} />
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
                    max={activeSpace.capacity}
                    value={attendees}
                    onChange={(e) => setAttendees(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="booking-voucher">Kode Voucher</label>
                  <input
                    id="booking-voucher"
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value)}
                    placeholder="Punya kode voucher? Misal: HEMAT20"
                  />
                </div>

                <div className="summary-box">
                  <div className="summary-row">
                    <span>Durasi</span>
                    <strong className="tabular">{estimatedHours} jam</strong>
                  </div>
                  <div className="summary-row">
                    <span>Subtotal</span>
                    <strong className="price">{formatRupiah(estimatedSubtotal)}</strong>
                  </div>
                  {user && user.role === 'MEMBER' ? (
                    <div className="summary-row">
                      <span className="muted">Saldo kamu</span>
                      <span className="tabular">{formatRupiah(user.walletBalance)}</span>
                    </div>
                  ) : null}

                  {estimatedSubtotal >= 500_000 ? (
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
    </div>
  );
}
