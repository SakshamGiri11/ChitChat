import { Loader2, Sparkles, Zap } from "lucide-react";
import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ApiClientError } from "../lib/api";

const DEMO_USERS = [
  {
    name: "Alex Rivera",
    handle: "alexrivera",
    email: "alex@chitchat.dev",
    password: "Password123!",
    role: "Staff Frontend Architect",
  },
  {
    name: "Maya Lin",
    handle: "mayalin",
    email: "maya@chitchat.dev",
    password: "Password123!",
    role: "Product Designer",
  },
];

export function AuthPage() {
  const { user, login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [identifier, setIdentifier] = useState("");
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});
    setSubmitting(true);

    try {
      if (mode === "login") {
        const loggedIn = await login(identifier.trim(), password);
        showToast(`Welcome back, ${loggedIn.name}!`, "success");
      } else {
        const created = await register({
          name: name.trim(),
          handle: handle.trim().toLowerCase().replace(/^@/, ""),
          email: email.trim(),
          password,
        });
        showToast(
          `Account created! Welcome to Chit Chat, ${created.name}.`,
          "success",
        );
      }
      navigate("/");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setFormError(err.message);
        if (err.details) setFieldErrors(err.details);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demo: (typeof DEMO_USERS)[number]) => {
    setFormError("");
    setFieldErrors({});
    setSubmitting(true);
    try {
      const loggedIn = await login(demo.email, demo.password);
      showToast(
        `Signed in as ${loggedIn.name} (@${loggedIn.handle})`,
        "success",
      );
      navigate("/");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-zinc-50 px-4 py-10 dark:bg-zinc-950">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-md">
            <Zap className="h-6 w-6 fill-current" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
            {mode === "login"
              ? "Sign in to Chit Chat"
              : "Create your Chit Chat account"}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Real conversations, thoughtful threads, zero clutter.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-5 flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setFormError("");
                setFieldErrors({});
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === "login"
                  ? "bg-white text-zinc-950 shadow-sm dark:bg-zinc-950 dark:text-zinc-50"
                  : "text-zinc-500"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setFormError("");
                setFieldErrors({});
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === "register"
                  ? "bg-white text-zinc-950 shadow-sm dark:bg-zinc-950 dark:text-zinc-50"
                  : "text-zinc-500"
              }`}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "login" ? (
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Email or @handle
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="alex@chitchat.dev or @alexrivera"
                  className="field-input mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Display name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={50}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="field-input mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                  />
                  {fieldErrors.name && (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-handle"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Handle
                  </label>
                  <span className="mt-0.5 block text-[11px] text-zinc-500">
                    Lowercase letters, numbers, and underscores (3–24 chars)
                  </span>
                  <input
                    id="reg-handle"
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    pattern="[a-z0-9_]{3,24}"
                    autoComplete="username"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value.toLowerCase())}
                    placeholder="alexrivera"
                    className="field-input mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                  />
                  <p className="field-error-msg mt-1 text-xs text-rose-600">
                    Use 3–24 lowercase letters, numbers, or underscores.
                  </p>
                  {fieldErrors.handle && (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.handle}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Email address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="field-input mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                  />
                  <p className="field-error-msg mt-1 text-xs text-rose-600">
                    Enter an email address in the format you@example.com.
                  </p>
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Password
              </label>
              {mode === "register" && (
                <span className="mt-0.5 block text-[11px] text-zinc-500">
                  Minimum 8 characters
                </span>
              )}
              <input
                id="auth-password"
                type="password"
                required
                minLength={mode === "register" ? 8 : 1}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="field-input mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>

          {/* One-click Demo User Login Helper */}
          <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              <Sparkles className="h-3.5 w-3.5 text-brand-600 dark:text-indigo-400" />
              <span>Instant Demo User Login</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DEMO_USERS.map((demo) => (
                <button
                  key={demo.handle}
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDemoLogin(demo)}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-left transition hover:border-brand-500 hover:bg-brand-50/40 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-indigo-500"
                >
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {demo.name}
                  </p>
                  <p className="text-[11px] text-zinc-500">@{demo.handle}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
