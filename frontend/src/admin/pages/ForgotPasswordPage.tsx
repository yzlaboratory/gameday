import { useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "../api";
import { Button } from "../ui";
import logo from "../../assets/logo.svg";
import { CLUB_NAME } from "../shell/club";
import "../../styles/admin.css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.post<{ message?: string }>(
        "/api/auth/forgot-password",
        { email: email.trim().toLowerCase() },
      );
      setMessage(
        res.message ??
          "Wenn ein Konto mit dieser E-Mail existiert, wurde eine E-Mail versendet.",
      );
    } catch (error_) {
      setError(
        error_ instanceof ApiError ? error_.message : "Anfrage fehlgeschlagen.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-shell flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={onSubmit}
        className="cs-card w-full max-w-sm p-6 relative md:p-8"
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <img src={logo} alt="" className="mb-4 w-16 h-16 rounded-lg" />
          <div className="caps text-[10.5px]" style={{ color: "var(--ink-3)" }}>
            {CLUB_NAME}
          </div>
          <h1
            className="font-display text-[28px] mt-1"
            style={{ letterSpacing: "-0.015em" }}
          >
            Passwort vergessen
          </h1>
        </div>
        {message ? (
          <div
            role="status"
            className="mb-4 rounded-md px-3 py-2 text-[12.5px]"
            style={{
              border: "1px solid oklch(0.5 0.16 160 / 0.5)",
              background: "oklch(0.25 0.14 160 / 0.25)",
              color: "oklch(0.88 0.1 160)",
            }}
          >
            {message}
          </div>
        ) : (
          <>
            <label className="mb-6 block">
              <span
                className="mb-1 block text-[11px] caps"
                style={{ color: "var(--ink-3)" }}
              >
                E-Mail
              </span>
              <input
                type="email"
                required
                autoComplete="username"
                className="cs-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-md px-3 py-2 text-[12px]"
                style={{
                  border: "1px solid oklch(0.5 0.15 25 / 0.5)",
                  background: "oklch(0.25 0.15 25 / 0.25)",
                  color: "oklch(0.85 0.12 25)",
                }}
              >
                {error}
              </div>
            )}
            <Button
              type="submit"
              kind="primary"
              size="lg"
              disabled={submitting}
              className="w-full justify-center"
            >
              {submitting ? "Senden…" : "Link zusenden"}
            </Button>
          </>
        )}
        <div className="mt-5 text-center text-[12px]">
          <Link to="/admin/login" style={{ color: "var(--primary-2)" }}>
            Zurück zur Anmeldung
          </Link>
        </div>
      </form>
    </main>
  );
}
