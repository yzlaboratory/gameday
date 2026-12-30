import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import { api, ApiError } from "../api";
import { Button, Card, PageHeader, Pill, useToast } from "../ui";
import * as Icons from "../ui/Icons";

interface AdminRow {
  id: number;
  email: string;
  must_change_password: number;
  created_at: string;
}

export default function AdminsPage() {
  const { notify } = useToast();
  const { admin: currentAdmin } = useAuth();
  const [rows, setRows] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resetLink, setResetLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [config, setConfig] = useState<{ oidc: boolean }>({ oidc: false });

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setRows(await api.get<AdminRow[]>("/api/auth/admins"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
    api
      .get<{ oidc: boolean }>("/api/auth/config")
      .then(setConfig)
      .catch(() => {});
  }, []);

  async function createAdmin(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      await api.post(
        "/api/auth/admins",
        config.oidc
          ? { email }
          : { email, password, mustChangePassword: true },
      );
      setEmail("");
      setPassword("");
      notify("Administrator angelegt");
      void load();
    } catch (error_) {
      setError(error_ instanceof ApiError ? error_.message : "Fehler");
    }
  }

  async function removeAdmin(r: AdminRow) {
    if (
      !window.confirm(
        `Zugang für ${r.email} wirklich entfernen? Alle Sitzungen werden beendet.`,
      )
    ) {
      return;
    }
    setError(null);
    try {
      await api.delete(`/api/auth/admins/${r.id}`);
      notify("Administrator entfernt");
      void load();
    } catch (error_) {
      setError(error_ instanceof ApiError ? error_.message : "Fehler");
    }
  }

  async function issueReset(r: AdminRow) {
    try {
      const res = await api.post<{ token: string }>("/api/auth/reset-link", {
        email: r.email,
      });
      setResetLink(`${window.location.origin}/admin/reset?token=${res.token}`);
      setCopied(false);
    } catch (error_) {
      setError(error_ instanceof ApiError ? error_.message : "Fehler");
    }
  }

  async function copyResetLink() {
    if (!resetLink) return;
    try {
      await navigator.clipboard.writeText(resetLink);
      setCopied(true);
      notify("Reset-Link kopiert");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      notify("Kopieren nicht möglich.", "error");
    }
  }

  return (
    <div>
      <PageHeader
        title="Administratoren"
        subtitle="Wer darf Inhalte bearbeiten, und wer benötigt ein Passwort-Reset."
      />

      <div className="px-4 pb-10 md:px-10 space-y-6">
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md px-4 py-3 text-[12.5px]"
            style={{
              border: "1px solid oklch(0.5 0.15 25 / 0.5)",
              background: "oklch(0.25 0.15 25 / 0.25)",
              color: "oklch(0.85 0.12 25)",
            }}
          >
            <span>{error}</span>
            <Button kind="ghost" size="sm" onClick={() => void load()}>
              Erneut versuchen
            </Button>
          </div>
        )}

        {resetLink && (
          <div
            className="rounded-md px-4 py-3 text-[12.5px]"
            style={{
              border: "1px solid oklch(0.5 0.16 160 / 0.5)",
              background: "oklch(0.25 0.14 160 / 0.25)",
              color: "oklch(0.88 0.1 160)",
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                Einmalig verwendbarer Reset-Link — manuell weitergeben:
                <div className="font-mono text-[11.5px] mt-1 break-all">
                  {resetLink}
                </div>
              </div>
              <Button
                kind="ghost"
                size="sm"
                leading={copied ? <Icons.Check size={12} /> : <Icons.Link size={12} />}
                onClick={() => void copyResetLink()}
                data-testid="admins-copy-reset"
              >
                {copied ? "Kopiert" : "Link kopieren"}
              </Button>
            </div>
          </div>
        )}

        <Card padded={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
          <div
            className="grid text-[10.5px] caps rule-b"
            style={{
              gridTemplateColumns: "1fr 140px 220px",
              color: "var(--ink-3)",
            }}
          >
            <div className="px-4 py-2.5">E-Mail</div>
            <div className="px-4 py-2.5">Erstellt</div>
            <div className="px-4 py-2.5 text-right">Aktion</div>
          </div>
          {loading && (
            <output
              className="block px-4 py-8 text-center text-[12.5px]"
              style={{ color: "var(--ink-3)" }}
            >
              Lade…
            </output>
          )}
          {rows.map((r) => (
            <div
              key={r.id}
              className="grid items-center"
              style={{
                gridTemplateColumns: "1fr 140px 220px",
                borderBottom: "1px solid var(--rule)",
              }}
            >
              <div className="px-4 py-2.5 min-w-0 flex items-center gap-2">
                <span
                  className="font-mono text-[13px] truncate"
                  style={{ color: "var(--ink)" }}
                >
                  {r.email}
                </span>
                {r.must_change_password ? (
                  <Pill tone="primary">Passwort-Reset fällig</Pill>
                ) : null}
              </div>
              <div
                className="px-4 py-2.5 font-mono text-[12px]"
                style={{ color: "var(--ink-2)" }}
              >
                {r.created_at.slice(0, 10)}
              </div>
              <div className="px-4 py-2.5 flex justify-end gap-2">
                {!config.oidc && (
                  <Button
                    kind="ghost"
                    size="sm"
                    className="whitespace-nowrap"
                    leading={<Icons.Link size={12} />}
                    onClick={() => issueReset(r)}
                  >
                    Reset-Link ausstellen
                  </Button>
                )}
                {currentAdmin?.email !== r.email && (
                  <Button
                    kind="ghost"
                    size="sm"
                    className="whitespace-nowrap"
                    onClick={() => void removeAdmin(r)}
                    data-testid="admins-remove"
                  >
                    Entfernen
                  </Button>
                )}
              </div>
            </div>
          ))}
          {!loading && rows.length === 0 && (
            <div
              className="px-4 py-8 text-center text-[12.5px]"
              style={{ color: "var(--ink-3)" }}
            >
              Keine Administratoren erfasst.
            </div>
          )}
            </div>
          </div>
        </Card>

        <Card>
          <div
            className="caps text-[10.5px] mb-3"
            style={{ color: "var(--ink-3)" }}
          >
            Neuer Administrator
          </div>
          <form
            onSubmit={createAdmin}
            className="grid gap-3 max-w-xl"
            style={{ gridTemplateColumns: "1fr" }}
          >
            <label className="block">
              <span
                className="mb-1 block text-[11px] caps"
                style={{ color: "var(--ink-3)" }}
              >
                E-Mail
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="cs-input"
              />
            </label>
            {!config.oidc && (
              <label className="block">
                <span
                  className="mb-1 block text-[11px] caps"
                  style={{ color: "var(--ink-3)" }}
                >
                  Startpasswort (min. 12 Zeichen)
                </span>
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="cs-input font-mono"
                />
              </label>
            )}
            {config.oidc && (
              <p
                className="text-[12px]"
                style={{ color: "var(--ink-2)" }}
              >
                Nach dem Anlegen erhält die Person eine E-Mail von yz-auth, um
                ihr Passwort festzulegen.
              </p>
            )}
            <div>
              <Button kind="primary" size="md" type="submit">
                Administrator anlegen
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
