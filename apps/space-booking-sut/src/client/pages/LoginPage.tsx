import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { ApiError, apiFetch, formatApiErrorMessage, type PublicUser } from '../api';
import { useAuth } from '../auth-context';

export function LoginPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();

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
      const data = await apiFetch<{ token: string; user: PublicUser }>('/auth/login', {
        method: 'POST',
        body: { email, password },
        token: null,
      });
      setSession(data.token, data.user);
      navigate(data.user.role === 'APPROVER' ? '/approvals' : '/spaces');
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        setFieldErrors(err.errors);
      }
      setError(formatApiErrorMessage(err, 'Belum bisa masuk. Cek lagi email dan password kamu ya.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <section className="auth-showcase" aria-label="Informasi platform">
        <div>
          <span className="brand-tag" style={{ display: 'inline-block', marginBottom: 14 }}>
            TWE Space
          </span>
          <h2>Booking ruang meeting & approval tim, semua di satu tempat</h2>
          <p>
            Pilih ruang sesuai kebutuhan tim, hemat pakai voucher, dan pantau approval langsung
            dari satu dashboard.
          </p>

          <div className="auth-features">
            <div className="auth-feature-item">
              <Building2 size={18} color="#5eead4" aria-hidden="true" />
              <div>
                <strong>Tersedia di 4 Kota</strong>
                <div style={{ color: '#cbd5e1' }}>
                  Jakarta, Bandung, Yogyakarta, dan Surabaya. Langsung cek slot kosong di tanggal
                  yang kamu mau.
                </div>
              </div>
            </div>
            <div className="auth-feature-item">
              <Wallet size={18} color="#5eead4" aria-hidden="true" />
              <div>
                <strong>Pakai Voucher, Batal Aman</strong>
                <div style={{ color: '#cbd5e1' }}>
                  Booking dibatalkan atau ditolak? Saldo dan kuota voucher langsung balik ke akunmu.
                </div>
              </div>
            </div>
            <div className="auth-feature-item">
              <ShieldCheck size={18} color="#5eead4" aria-hidden="true" />
              <div>
                <strong>Approval Mulai Rp 500.000</strong>
                <div style={{ color: '#cbd5e1' }}>
                  Di bawah Rp 500.000 langsung aktif; mulai Rp 500.000 otomatis diteruskan ke
                  Approver.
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
              Member 2 (IDOR): <code>member2@twe.test</code> / <code>Password123!</code>
            </li>
            <li>
              Approver: <code>approver@twe.test</code> / <code>Password123!</code>
            </li>
          </ul>
        </details>
      </section>

      <section className="auth-form-panel">
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: 22 }}>Masuk ke TWE Space</h1>
          <p className="muted" style={{ marginTop: 6, marginBottom: 0 }}>
            Masuk pakai email dan password akunmu.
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
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="member1@twe.test"
            />
            {fieldErrors.email?.[0] ? (
              <p className="field-error">{fieldErrors.email[0]}</p>
            ) : null}
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <div className="password-field">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password123!"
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
            {submitting ? 'Sedang masuk...' : 'Masuk'}
          </button>
        </form>

        <p className="muted" style={{ marginTop: 18, marginBottom: 0, textAlign: 'center' }}>
          <Sparkles size={14} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Belum punya akun? <Link to="/register">Daftar</Link>
        </p>
      </section>
    </div>
  );
}
