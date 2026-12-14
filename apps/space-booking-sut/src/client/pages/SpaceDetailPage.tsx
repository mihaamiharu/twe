import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { ApiError, apiFetch, formatApiErrorMessage, formatRupiah, type SpaceItem } from '../api';
import { BookingDrawer, getDefaultBookingDate } from '../components/BookingDrawer';

function parseOperatingHourBounds(operatingHours?: string): { startHour: number; endHour: number } {
  if (!operatingHours) return { startHour: 8, endHour: 21 };
  const matches = operatingHours.match(/\b(\d{1,2}):(\d{2})\b/g);
  if (matches && matches.length >= 2) {
    const startH = Number(matches[0]?.split(':')[0]);
    const endH = Number(matches[1]?.split(':')[0]);
    if (
      Number.isInteger(startH) &&
      Number.isInteger(endH) &&
      startH >= 0 &&
      endH <= 24 &&
      endH > startH
    ) {
      return { startHour: startH, endHour: endH };
    }
  }
  return { startHour: 8, endHour: 21 };
}

function buildHourlySlots(operatingHours?: string): Array<{ startTime: string; endTime: string }> {
  const { startHour, endHour } = parseOperatingHourBounds(operatingHours);
  const slots: Array<{ startTime: string; endTime: string }> = [];
  for (let h = startHour; h < endHour; h += 1) {
    slots.push({
      startTime: `${String(h).padStart(2, '0')}:00`,
      endTime: `${String(h + 1).padStart(2, '0')}:00`,
    });
  }
  return slots;
}

export function SpaceDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [space, setSpace] = useState<SpaceItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [checkDate, setCheckDate] = useState('');
  const [checkingSlots, setCheckingSlots] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);

  const [heroImgError, setHeroImgError] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const fetchSpaceDetail = useCallback(async (spaceId: string, date?: string) => {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return apiFetch<SpaceItem>(`/spaces/${encodeURIComponent(spaceId)}${qs}`);
  }, []);

  const loadInitialSpace = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    setHeroImgError(false);

    try {
      const data = await fetchSpaceDetail(id);
      setSpace(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
      } else {
        setError(formatApiErrorMessage(err, 'Gagal memuat detail ruang.'));
      }
    } finally {
      setLoading(false);
    }
  }, [id, fetchSpaceDetail]);

  useEffect(() => {
    setCheckDate('');
    setSlotError(null);
    void loadInitialSpace();
  }, [loadInitialSpace]);

  const handleCheckDateChange = async (nextDate: string) => {
    setCheckDate(nextDate);
    setSlotError(null);
    if (!id) return;

    setCheckingSlots(true);
    try {
      const updated = await fetchSpaceDetail(id, nextDate || undefined);
      setSpace(updated);
    } catch (err) {
      setSlotError(formatApiErrorMessage(err, 'Gagal memeriksa ketersediaan slot.'));
    } finally {
      setCheckingSlots(false);
    }
  };

  const handleBookingCreated = async () => {
    if (!id) return;
    try {
      const updated = await fetchSpaceDetail(id, checkDate || undefined);
      setSpace(updated);
    } catch {
      // Non-fatal refresh after booking creation
    }
  };

  const hourlySlots = useMemo(
    () => buildHourlySlots(space?.operatingHours),
    [space?.operatingHours],
  );

  const slotAvailability = useMemo(() => {
    const booked = space?.bookedSlots ?? [];
    return hourlySlots.map((slot) => {
      const match = booked.find(
        (b) => b.startTime < slot.endTime && b.endTime > slot.startTime,
      );
      return {
        ...slot,
        isBooked: Boolean(match),
        status: match?.status ?? null,
      };
    });
  }, [hourlySlots, space?.bookedSlots]);

  if (loading) {
    return (
      <div className="space-detail-skeleton" aria-busy="true">
        <div className="skeleton" style={{ height: 18, width: 220, marginBottom: 18 }} />
        <div className="skeleton" style={{ height: 320, borderRadius: 16, marginBottom: 24 }} />
        <div className="space-detail-grid">
          <div className="card">
            <div className="skeleton" style={{ height: 28, width: '55%', marginBottom: 12 }} />
            <div className="skeleton" style={{ height: 16, width: '80%', marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 16, width: '65%' }} />
          </div>
          <div className="card">
            <div className="skeleton" style={{ height: 28, width: '60%', marginBottom: 14 }} />
            <div className="skeleton" style={{ height: 42, width: '100%' }} />
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="card empty-detail-card">
        <nav aria-label="Breadcrumb" className="breadcrumb" style={{ marginBottom: 16 }}>
          <Link to="/spaces">Daftar Ruang</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Tidak Ditemukan</span>
        </nav>
        <h1>Ruang tidak ditemukan</h1>
        <p className="muted" style={{ marginTop: 8, marginBottom: 20 }}>
          Ruang yang kamu cari tidak tersedia atau URL sudah berubah.
        </p>
        <Link to="/spaces" className="btn btn-primary">
          Kembali ke Daftar Ruang
        </Link>
      </div>
    );
  }

  if (error || !space) {
    return (
      <div className="card">
        <div role="alert" className="alert">
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error ?? 'Gagal memuat detail ruang.'}</span>
        </div>
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void loadInitialSpace()}
          >
            Coba Lagi
          </button>
          <Link to="/spaces" className="btn btn-secondary">
            Kembali ke Daftar Ruang
          </Link>
        </div>
      </div>
    );
  }

  const heroSrc = space.imageUrl || `/images/spaces/${space.id}.webp`;
  const freeSlotCount = slotAvailability.filter((s) => !s.isBooked).length;
  const bookedSlotCount = slotAvailability.length - freeSlotCount;

  return (
    <div>
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link to="/spaces">Daftar Ruang</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{space.name}</span>
      </nav>

      <div className="space-detail-hero">
        {heroImgError ? (
          <div className="space-detail-hero-fallback" aria-hidden="true">
            <Building2 size={48} />
          </div>
        ) : (
          <img
            src={heroSrc}
            alt={space.name}
            className="space-detail-hero-img"
            onError={() => setHeroImgError(true)}
          />
        )}
        <div className="space-detail-hero-badges">
          <span className="thumb-pill">
            <MapPin size={12} aria-hidden="true" />
            {space.city}
          </span>
          {space.category ? (
            <span className="thumb-pill thumb-pill--dark">{space.category}</span>
          ) : null}
          {typeof space.rating === 'number' ? (
            <span className="thumb-pill thumb-pill--dark">{space.rating.toFixed(1)}★</span>
          ) : null}
        </div>
      </div>

      <div className="space-detail-grid">
        <div className="space-detail-main">
          <section className="card">
            <div className="space-detail-title-row">
              <div>
                <h1>{space.name}</h1>
                <p className="muted" style={{ margin: '6px 0 0' }}>
                  <MapPin
                    size={14}
                    aria-hidden="true"
                    style={{ verticalAlign: '-2px', marginRight: 5 }}
                  />
                  {space.address}
                </p>
              </div>
              {typeof space.rating === 'number' ? (
                <div className="rating-pill-box">
                  <Star size={15} fill="#f59e0b" color="#f59e0b" aria-hidden="true" />
                  <strong>{space.rating.toFixed(1)}</strong>
                  <span className="muted">({space.reviewCount ?? 0} ulasan)</span>
                </div>
              ) : null}
            </div>

            <div className="detail-meta-grid">
              <div className="detail-meta-item">
                <Layers size={16} aria-hidden="true" />
                <div>
                  <span className="detail-meta-label">Lantai & Kategori</span>
                  <strong>{[space.floor, space.category].filter(Boolean).join(' · ')}</strong>
                </div>
              </div>
              <div className="detail-meta-item">
                <Users size={16} aria-hidden="true" />
                <div>
                  <span className="detail-meta-label">Kapasitas</span>
                  <strong>Maks. {space.capacity} orang</strong>
                </div>
              </div>
              <div className="detail-meta-item">
                <Clock size={16} aria-hidden="true" />
                <div>
                  <span className="detail-meta-label">Jam Operasional</span>
                  <strong>{space.operatingHours || '08:00–21:00 WIB'}</strong>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <h2>Tentang Ruang Ini</h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{space.description}</p>
            </div>

            <div className="detail-section">
              <h2>Fasilitas Tersedia</h2>
              <ul className="tag-list">
                {space.facilities.map((facility) => (
                  <li key={facility} className="tag">
                    {facility}
                  </li>
                ))}
              </ul>
            </div>

            {space.cancellationPolicy ? (
              <div className="detail-policy-box">
                <ShieldCheck
                  size={18}
                  color="#0f766e"
                  aria-hidden="true"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <div>
                  <strong>Kebijakan Pembatalan</strong>
                  <p style={{ margin: '4px 0 0', fontSize: 13 }}>{space.cancellationPolicy}</p>
                </div>
              </div>
            ) : null}
          </section>

          <section className="card" aria-label="Ketersediaan jadwal">
            <div className="space-header" style={{ alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h2 style={{ margin: 0 }}>Ketersediaan Jadwal</h2>
                <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
                  Pilih tanggal untuk melihat slot yang masih kosong dan yang sudah terisi.
                </p>
              </div>
            </div>

            <div className="slot-checker-controls">
              <div className="form-group" style={{ marginBottom: 0, flex: '1 1 220px' }}>
                <label htmlFor="detail-check-date">Cek Ketersediaan Slot</label>
                <input
                  id="detail-check-date"
                  type="date"
                  value={checkDate}
                  onChange={(e) => void handleCheckDateChange(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void handleCheckDateChange(getDefaultBookingDate())}
              >
                <Calendar size={14} aria-hidden="true" />
                Cek Besok
              </button>
            </div>

            {slotError ? (
              <div role="alert" className="alert" style={{ marginTop: 14, marginBottom: 0 }}>
                <AlertCircle size={17} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{slotError}</span>
              </div>
            ) : null}

            {!checkDate ? (
              <div className="empty-state" style={{ marginTop: 16, padding: '22px 16px' }}>
                Pilih tanggal di atas atau klik <strong>Cek Besok</strong> untuk melihat jadwal slot
                harian ruang ini.
              </div>
            ) : checkingSlots ? (
              <p className="muted" style={{ marginTop: 16 }}>
                Memeriksa ketersediaan slot untuk {checkDate}...
              </p>
            ) : (
              <div style={{ marginTop: 16 }}>
                <div className="slot-summary-bar">
                  <span className="slot-legend-item">
                    <CheckCircle2 size={14} color="#166534" aria-hidden="true" />
                    Tersedia ({freeSlotCount} slot)
                  </span>
                  <span className="slot-legend-item">
                    <Clock size={14} color="#9a3412" aria-hidden="true" />
                    Terisi ({bookedSlotCount} slot)
                  </span>
                </div>

                {space.bookedSlots && space.bookedSlots.length > 0 ? (
                  <div className="slot-chips" style={{ marginBottom: 12 }}>
                    <span className="muted" style={{ fontSize: 12 }}>
                      Jadwal terbooking:
                    </span>
                    {space.bookedSlots.map((slot) => (
                      <span
                        key={`${slot.startTime}-${slot.endTime}`}
                        className="slot-chip"
                      >
                        {slot.startTime}–{slot.endTime} ({slot.status})
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="slot-grid">
                  {slotAvailability.map((slot) => (
                    <div
                      key={`${slot.startTime}-${slot.endTime}`}
                      className={`slot-item ${
                        slot.isBooked ? 'slot-item--booked' : 'slot-item--free'
                      }`}
                    >
                      <span className="tabular" style={{ fontWeight: 600 }}>
                        {slot.startTime}–{slot.endTime}
                      </span>
                      <span className="slot-item-state">
                        {slot.isBooked ? 'Terisi' : 'Tersedia'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="space-detail-sidebar">
          <div className="card sticky-booking-card">
            <div className="sticky-price-row">
              <span className="price" style={{ fontSize: 22 }}>
                {formatRupiah(space.hourlyRate)}
              </span>
              <span className="muted">/ jam</span>
            </div>

            <div className="summary-box" style={{ marginTop: 14 }}>
              <div className="summary-row">
                <span className="muted">Kota</span>
                <strong>{space.city}</strong>
              </div>
              <div className="summary-row">
                <span className="muted">Kapasitas</span>
                <strong>Maks. {space.capacity} orang</strong>
              </div>
              <div className="summary-row">
                <span className="muted">Jam Operasional</span>
                <span>{space.operatingHours || '08:00–21:00 WIB'}</span>
              </div>
            </div>

            <div className="notice-amber" style={{ marginBottom: 16 }}>
              Transaksi mulai Rp 500.000 otomatis memerlukan persetujuan Approver (
              <strong>PENDING_APPROVAL</strong>).
            </div>

            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => setDrawerOpen(true)}
            >
              Pesan Ruang
            </button>
          </div>
        </aside>
      </div>

      <BookingDrawer
        space={drawerOpen ? space : null}
        initialDate={checkDate || undefined}
        onClose={() => setDrawerOpen(false)}
        onBookingCreated={handleBookingCreated}
      />
    </div>
  );
}
