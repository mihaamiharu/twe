import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { ApiError, apiFetch, formatApiErrorMessage, type PublicUser } from '../api';
import { useAuth } from '../auth-context';

export function RegisterPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const data = await apiFetch<{ token: string; user: PublicUser }>('/auth/register', {
        method: 'POST',
        body: { name, email, password },
        token: null,
      });
      setSession(data.token, data.user);
      navigate('/spaces');
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        setFieldErrors(err.errors);
      }
      setError(formatApiErrorMessage(err, 'Pendaftaran belum berhasil. Cek lagi data yang kamu isi ya.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <section className="auth-showcase" aria-label="Keuntungan akun Member">
        <div>
          <span className="brand-tag" style={{ display: 'inline-block', marginBottom: 14 }}>
            Daftar Member
          </span>
          <h2>Langsung siap booking ruang buat tim kamu</h2>
          <p>
            Begitu akun jadi, saldo awal Rp 1.000.000 langsung masuk dan siap dipakai booking ruang
            meeting.
          </p>

          <div className="auth-features">
            <div className="auth-feature-item">
              <Wallet size={18} color="#5eead4" aria-hidden="true" />
              <div>
                <strong>Saldo Awal Rp 1.000.000</strong>
                <div style={{ color: '#cbd5e1' }}>
                  Langsung aktif begitu daftar, tanpa perlu tunggu verifikasi.
                </div>
              </div>
            </div>
            <div className="auth-feature-item">
              <Sparkles size={18} color="#5eead4" aria-hidden="true" />
              <div>
                <strong>Makin Hemat Pakai Voucher</strong>
                <div style={{ color: '#cbd5e1' }}>
                  Coba kode <code>HEMAT20</code> biar dapat diskon 20% pas booking.
                </div>
              </div>
            </div>
            <div className="auth-feature-item">
              <CheckCircle2 size={18} color="#5eead4" aria-hidden="true" />
              <div>
                <strong>Update Status Langsung Masuk</strong>
                <div style={{ color: '#cbd5e1' }}>
                  Tahu seketika saat booking disetujui, ditolak, atau dibatalkan.
                </div>
              </div>
            </div>
          </div>
        </div>

        <details className="demo-details">
          <summary>Lihat akun demo</summary>
          <ul>
            <li>
              Member 1: <code>member1@twe.test</code> / <code>Password123!</code>
            </li>
            <li>
              Approver: <code>approver@twe.test</code> / <code>Password123!</code>
            </li>
          </ul>
        </details>
      </section>

      <section className="auth-form-panel">
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: 22 }}>Buat Akun Member</h1>
          <p className="muted" style={{ marginTop: 6, marginBottom: 0 }}>
            Isi data singkat di bawah ini buat mulai booking ruang.
          </p>
        </div>

        {error ? (
          <div role="alert" className="alert">
            <AlertCircle size={17} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="register-name">Nama Lengkap</label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dewi Lestari"
            />
            {fieldErrors.name?.[0] ? (
              <p className="field-error">{fieldErrors.name[0]}</p>
            ) : null}
          </div>

          <div className="form-group">
            <label htmlFor="register-email">Email</label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dewi@twe.test"
            />
            {fieldErrors.email?.[0] ? (
              <p className="field-error">{fieldErrors.email[0]}</p>
            ) : null}
          </div>

          <div className="form-group">
            <label htmlFor="register-password">Password</label>
            <div className="password-field">
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password?.[0] ? (
              <p className="field-error">{fieldErrors.password[0]}</p>
            ) : null}
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Membuat akun...' : 'Daftar'}
          </button>
        </form>

        <p className="muted" style={{ marginTop: 18, marginBottom: 0, textAlign: 'center' }}>
          Sudah punya akun? <Link to="/login">Masuk</Link>
        </p>
      </section>
    </div>
  );
}
