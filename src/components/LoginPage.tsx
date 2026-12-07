import { FormEvent, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { API_BASE_URL, saveAdminToken } from '../lib/api';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  lastLoginAt?: string;
}

interface LoginPageProps {
  onLoginSuccess: (admin: AdminUser, token?: string) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          email: trimmedEmail,
          password,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        admin?: AdminUser;
        user?: AdminUser;
        token?: string;
        accessToken?: string;
        sessionToken?: string;
        data?: {
          admin?: AdminUser;
          user?: AdminUser;
          token?: string;
          accessToken?: string;
          sessionToken?: string;
        };
        message?: string;
        error?: string;
      } | null;

      if (!response.ok) {
        if (response.status === 404) {
          setError(
            payload?.message ||
              payload?.error ||
              'Login API (/api/admin/auth/login) returned 404. Set VITE_API_PROXY_TARGET or VITE_API_BASE_URL in .env.local to your backend URL and restart npm run dev.'
          );
          return;
        }

        setError(
          payload?.message ||
            payload?.error ||
            'Invalid email or password. Please try again.'
        );
        return;
      }

      const adminUser: AdminUser = payload?.admin ??
        payload?.user ??
        payload?.data?.admin ??
        payload?.data?.user ?? {
          id: 'admin',
          name: 'Admin',
          email: trimmedEmail,
          role: 'admin',
        };

      const authHeader = response.headers.get('authorization');
      const headerToken =
        authHeader?.replace(/^Bearer\s+/i, '').trim() ||
        response.headers.get('x-auth-token')?.trim() ||
        response.headers.get('x-access-token')?.trim() ||
        response.headers.get('x-admin-token')?.trim();
      const token =
        payload?.token ??
        payload?.accessToken ??
        payload?.sessionToken ??
        payload?.data?.token ??
        payload?.data?.accessToken ??
        payload?.data?.sessionToken ??
        (headerToken || undefined);

      saveAdminToken(token);
      onLoginSuccess(adminUser, token);
    } catch {
      setError('Unable to reach authentication server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 flex flex-col">
      {/* Top Navbar with logo in top-left corner */}
      <header className="h-14 shrink-0 border-b border-zinc-200 bg-white px-5 sm:px-6 flex items-center">
        <div className="flex items-center gap-3 select-none">
          <svg
            width="28"
            height="24"
            viewBox="0 0 40 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M20 3L37 31L20 34L3 31L20 3Z"
              stroke="#111111"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path
              d="M20 10L30 27L20 29L10 27L20 10Z"
              stroke="#111111"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M20 17L24.5 24.5L20 25.5L15.5 24.5L20 17Z"
              fill="#111111"
            />
          </svg>
          <div className="flex flex-col">
            <span className="font-display text-[14px] font-bold tracking-[0.04em] leading-tight uppercase text-zinc-900">
              MST BLOCKCHAIN
            </span>
            <span className="text-[8.5px] font-medium tracking-[0.14em] leading-tight uppercase text-zinc-500">
              STARTUP BUILDER
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[480px]">
          {/* Clean Light Card */}
          <section
            aria-labelledby="admin-login-title"
            className="rounded-2xl border border-zinc-200 bg-white p-8 sm:p-10 shadow-sm"
          >
          <div className="mb-7">
            <h1
              id="admin-login-title"
              className="font-display text-2xl font-semibold tracking-tight text-zinc-900"
            >
              Sign in to Builders Admin
            </h1>
            <p className="mt-1.5 text-sm text-zinc-500">
              Enter your admin credentials to access project reviews.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-medium text-zinc-700 mb-2"
              >
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="admin@example.com"
                aria-invalid={Boolean(error)}
                className="w-full h-11 rounded-lg border border-zinc-300 bg-white px-4 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition focus:border-[#0016CB] focus:ring-2 focus:ring-[#0016CB]/15"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-zinc-700 mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(error)}
                  className="w-full h-11 rounded-lg border border-zinc-300 bg-white pl-4 pr-11 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition focus:border-[#0016CB] focus:ring-2 focus:ring-[#0016CB]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full h-11 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>
        </section>
        </div>
      </main>
    </div>
  );
}
