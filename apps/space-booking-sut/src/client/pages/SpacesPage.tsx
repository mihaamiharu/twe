import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Layers,
  MapPin,
  Search,
  Users,
} from 'lucide-react';
import {
  ApiError,
  apiFetch,
  formatApiErrorMessage,
  formatRupiah,
  type SpaceItem,
  type SpaceSortOption,
  type SpacesListResponse,
} from '../api';
import { BookingDrawer } from '../components/BookingDrawer';
import { SpaceThumbnail } from '../components/SpaceThumbnail';

const PAGE_LIMIT = 6;

const CITY_OPTIONS = [
  { label: 'Semua Kota', value: '' },
  { label: 'Jakarta', value: 'Jakarta' },
  { label: 'Bandung', value: 'Bandung' },
  { label: 'Yogyakarta', value: 'Yogyakarta' },
  { label: 'Surabaya', value: 'Surabaya' },
] as const;

const CATEGORY_OPTIONS = [
  { label: 'Semua Kategori', value: '' },
  { label: 'Meeting Room', value: 'Meeting Room' },
  { label: 'Creative Studio', value: 'Creative Studio' },
  { label: 'Boardroom', value: 'Boardroom' },
  { label: 'Focus Pod', value: 'Focus Pod' },
  { label: 'Auditorium', value: 'Auditorium' },
] as const;

const SORT_OPTIONS: readonly { label: string; value: SpaceSortOption }[] = [
  { label: 'Rekomendasi', value: 'featured' },
  { label: 'Harga Terendah', value: 'price_asc' },
  { label: 'Harga Tertinggi', value: 'price_desc' },
  { label: 'Kapasitas Terbesar', value: 'capacity_desc' },
  { label: 'Rating Tertinggi', value: 'rating_desc' },
];

const FACILITY_OPTIONS = [
  'Projector',
  'Video Conference',
  'Whiteboard',
  'Coffee Corner',
  'Soundproof',
  'Smart TV',
] as const;

interface SpaceFilters {
  city: string;
  category: string;
  minCapacity: string;
  date: string;
  q: string;
  sort: SpaceSortOption;
  facilities: string[];
  page: number;
}

const DEFAULT_FILTERS: SpaceFilters = {
  city: '',
  category: '',
  minCapacity: '',
  date: '',
  q: '',
  sort: 'featured',
  facilities: [],
  page: 1,
};

export function SpacesPage() {
  // Filter state
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [minCapacity, setMinCapacity] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SpaceSortOption>('featured');
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);

  // Pagination & list state
  const [spaces, setSpaces] = useState<SpaceItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingSpaces, setLoadingSpaces] = useState(true);
  const [spacesError, setSpacesError] = useState<string | null>(null);

  // Booking drawer state
  const [activeSpace, setActiveSpace] = useState<SpaceItem | null>(null);

  const loadSpaces = useCallback(async (filters: SpaceFilters) => {
    setLoadingSpaces(true);
    setSpacesError(null);

    const params = new URLSearchParams();
    if (filters.city.trim()) params.set('city', filters.city.trim());
    if (filters.category.trim()) params.set('category', filters.category.trim());
    if (filters.minCapacity.trim()) params.set('minCapacity', filters.minCapacity.trim());
    if (filters.date.trim()) params.set('date', filters.date.trim());
    if (filters.q.trim()) params.set('q', filters.q.trim());
    if (filters.facilities.length > 0) params.set('facility', filters.facilities.join(','));
    if (filters.sort && filters.sort !== 'featured') params.set('sort', filters.sort);
    params.set('page', String(filters.page));
    params.set('limit', String(PAGE_LIMIT));

    const qs = params.toString();
    const url = qs ? `/spaces?${qs}` : '/spaces';

    try {
      const data = await apiFetch<Partial<SpacesListResponse>>(url);
      const items = Array.isArray(data?.items) ? data.items : [];
      const totalCount = typeof data?.total === 'number' ? data.total : items.length;
      const currentPage = typeof data?.page === 'number' ? data.page : filters.page;
      const limitCount = typeof data?.limit === 'number' ? data.limit : PAGE_LIMIT;
      const pagesCount =
        typeof data?.totalPages === 'number'
          ? Math.max(1, data.totalPages)
          : Math.max(1, Math.ceil(totalCount / limitCount));

      setSpaces(items);
      setTotal(totalCount);
      setPage(currentPage);
      setTotalPages(pagesCount);
    } catch (err) {
      setSpaces([]);
      setTotal(0);
      setTotalPages(1);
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
  }, []);

  useEffect(() => {
    void loadSpaces(DEFAULT_FILTERS);
  }, [loadSpaces]);

  const currentFilters = (overrides: Partial<SpaceFilters> = {}): SpaceFilters => ({
    city,
    category,
    minCapacity,
    date: filterDate,
    q: query,
    sort,
    facilities: selectedFacilities,
    page,
    ...overrides,
  });

  const handleCityChip = (selectedCity: string) => {
    setCity(selectedCity);
    void loadSpaces(currentFilters({ city: selectedCity, page: 1 }));
  };

  const handleFacilityToggle = (facility: string) => {
    const nextFacilities = selectedFacilities.includes(facility)
      ? selectedFacilities.filter((f) => f !== facility)
      : [...selectedFacilities, facility];
    setSelectedFacilities(nextFacilities);
    void loadSpaces(currentFilters({ facilities: nextFacilities, page: 1 }));
  };

  const handleSortChange = (nextSort: SpaceSortOption) => {
    setSort(nextSort);
    void loadSpaces(currentFilters({ sort: nextSort, page: 1 }));
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadSpaces(currentFilters({ page: 1 }));
  };

  const handleResetFilters = () => {
    setCity('');
    setCategory('');
    setMinCapacity('');
    setFilterDate('');
    setQuery('');
    setSort('featured');
    setSelectedFacilities([]);
    void loadSpaces(DEFAULT_FILTERS);
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;
    void loadSpaces(currentFilters({ page: nextPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookingCreated = async () => {
    if (filterDate) {
      await loadSpaces(currentFilters());
    }
  };

  const startIndex = total > 0 ? (page - 1) * PAGE_LIMIT + 1 : 0;
  const endIndex = total > 0 ? Math.min(total, startIndex + spaces.length - 1) : 0;
  const pageNumbers = Array.from({ length: totalPages }, (_, idx) => idx + 1);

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
              <label htmlFor="filter-category">Kategori</label>
              <select
                id="filter-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORY_OPTIONS.map((opt) => (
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

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="filter-sort">Urutkan</label>
              <select
                id="filter-sort"
                value={sort}
                onChange={(e) => handleSortChange(e.target.value as SpaceSortOption)}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="filter-secondary-row">
            <div className="facility-filter-group" role="group" aria-label="Filter fasilitas">
              <span className="facility-filter-label">Fasilitas:</span>
              {FACILITY_OPTIONS.map((facility) => {
                const active = selectedFacilities.includes(facility);
                return (
                  <button
                    key={facility}
                    type="button"
                    aria-pressed={active}
                    className={`chip chip-sm${active ? ' active' : ''}`}
                    onClick={() => handleFacilityToggle(facility)}
                  >
                    {facility}
                  </button>
                );
              })}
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
        <div className="space-header catalog-header">
          <div>
            <h2 style={{ margin: 0 }}>Daftar Ruang ({total})</h2>
            {!loadingSpaces && !spacesError && total > 0 ? (
              <p className="muted catalog-summary">
                Menampilkan {startIndex}–{endIndex} dari {total} ruang
              </p>
            ) : null}
          </div>
          {filterDate ? (
            <span className="sandbox-pill">
              <Calendar
                size={12}
                aria-hidden="true"
                style={{ verticalAlign: '-1px', marginRight: 4 }}
              />
              Slot · {filterDate}
            </span>
          ) : null}
        </div>

        {loadingSpaces ? (
          <div className="spaces-grid" aria-busy="true">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="skeleton-card">
                <div className="skeleton" style={{ height: 164, borderRadius: 0 }} />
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
              onClick={() => void loadSpaces(currentFilters())}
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
          <>
            <div className="spaces-grid">
              {spaces.map((space) => (
                <article key={space.id} className="space-card">
                  <SpaceThumbnail space={space} />

                  <div className="space-card-body">
                    <div>
                      <div className="space-meta-row">
                        {space.floor || space.category ? (
                          <span className="space-floor-cat">
                            <Layers size={12} aria-hidden="true" />
                            {[space.floor, space.category].filter(Boolean).join(' · ')}
                          </span>
                        ) : null}
                        {typeof space.rating === 'number' ? (
                          <span className="space-rating-inline">
                            <span className="rating-star-char">★</span>{' '}
                            {space.rating.toFixed(1)} ({space.reviewCount ?? 0} ulasan)
                          </span>
                        ) : null}
                      </div>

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
                      <div className="btn-row">
                        <Link to={`/spaces/${space.id}`} className="btn btn-secondary">
                          Lihat Detail
                        </Link>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => setActiveSpace(space)}
                        >
                          Pesan Ruang
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {totalPages > 1 ? (
              <nav className="pagination-bar" aria-label="Paginasi daftar ruang">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => handlePageChange(page - 1)}
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  Sebelumnya
                </button>

                <div className="pagination-pages">
                  {pageNumbers.map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      className={`btn btn-sm ${
                        pageNum === page ? 'btn-primary' : 'btn-secondary'
                      }`}
                      aria-current={pageNum === page ? 'page' : undefined}
                      onClick={() => handlePageChange(pageNum)}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => handlePageChange(page + 1)}
                >
                  Berikutnya
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </nav>
            ) : null}
          </>
        )}
      </section>

      <BookingDrawer
        space={activeSpace}
        initialDate={filterDate}
        onClose={() => setActiveSpace(null)}
        onBookingCreated={handleBookingCreated}
      />
    </div>
  );
}
