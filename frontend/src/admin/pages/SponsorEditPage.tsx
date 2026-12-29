import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiError } from "../api";
import type { Media, Sponsor, SponsorStatus } from "../types";
import MediaUploader from "../components/MediaUploader";
import { Button, Card, PageHeader, useToast } from "../ui";

const STATUS_LABEL: Record<SponsorStatus, string> = {
  active: "Aktiv",
  archived: "Archiviert",
};

export default function SponsorEditPage() {
  const nav = useNavigate();
  const { id } = useParams();
  const editing = id !== undefined;
  const { notify } = useToast();
  const [loading, setLoading] = useState(editing);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [logo, setLogo] = useState<Media | null>(null);
  const [weight, setWeight] = useState(50);
  const [status, setStatus] = useState<SponsorStatus>("active");
  const [activeFrom, setActiveFrom] = useState("");
  const [activeUntil, setActiveUntil] = useState("");

  useEffect(() => {
    if (!editing) return;
    let cancelled = false;
    api
      .get<Sponsor[]>("/api/sponsors")
      .then((all) => {
        if (cancelled) return;
        const s = all.find((x) => x.id === Number(id));
        if (!s) {
          setError("Sponsor nicht gefunden.");
          setLoading(false);
          return;
        }
        setName(s.name);
        setTagline(s.tagline ?? "");
        setLinkUrl(s.linkUrl);
        setLogo(s.logo);
        setWeight(s.weight);
        setStatus(s.status);
        setActiveFrom(s.activeFrom?.slice(0, 16) ?? "");
        setActiveUntil(s.activeUntil?.slice(0, 16) ?? "");
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Sponsor konnte nicht geladen werden.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [editing, id]);

  async function onSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!logo) {
      setError("Bitte ein Logo hochladen.");
      return;
    }
    setSaving(true);
    const payload = {
      name,
      tagline: tagline || null,
      linkUrl,
      logoMediaId: logo.id,
      weight,
      status,
      activeFrom: activeFrom ? new Date(activeFrom).toISOString() : null,
      activeUntil: activeUntil ? new Date(activeUntil).toISOString() : null,
      ...(editing
        ? {}
        : { logoHasOwnBackground: false, cardPalette: "transparent" }),
    };
    try {
      if (editing) await api.patch(`/api/sponsors/${id}`, payload);
      else await api.post("/api/sponsors", payload);
      notify("Sponsor gespeichert");
      void nav("/admin/sponsors");
    } catch (error_) {
      if (error_ instanceof ApiError) setError(error_.message);
      else setError("Speichern fehlgeschlagen.");
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div
        role="status"
        className="px-4 py-20 md:px-10 text-center"
        style={{ color: "var(--ink-3)" }}
      >
        Lade…
      </div>
    );
  }

  const logoSrc =
    logo?.variants["400w"] || logo?.variants["200w"] || logo?.variants.svg;

  return (
    <div>
      <PageHeader
        title={editing ? "Sponsor bearbeiten" : "Neuer Sponsor"}
        subtitle="Name, Logo, Gewichtung und Zeitraum der Einblendung."
        right={
          <Button kind="ghost" size="md" onClick={() => nav("/admin/sponsors")}>
            Abbrechen
          </Button>
        }
      />

      <div className="px-4 pb-10 md:px-10">
        <form
          onSubmit={onSubmit}
          className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]"
        >
          <div className="space-y-4">
            <Card>
              <label className="block mb-3">
                <span
                  className="mb-1 block text-[11px] caps"
                  style={{ color: "var(--ink-3)" }}
                >
                  Name
                </span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="cs-input"
                />
              </label>
              <label className="block mb-3">
                <span
                  className="mb-1 block text-[11px] caps"
                  style={{ color: "var(--ink-3)" }}
                >
                  Untertitel (optional)
                </span>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="cs-input"
                />
              </label>
              <label className="block">
                <span
                  className="mb-1 block text-[11px] caps"
                  style={{ color: "var(--ink-3)" }}
                >
                  Link
                </span>
                <input
                  type="url"
                  required
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="cs-input"
                />
              </label>
            </Card>

            <Card>
              <div
                className="caps text-[10.5px] mb-2"
                style={{ color: "var(--ink-3)" }}
              >
                Logo
              </div>
              <MediaUploader
                kind="sponsor"
                value={logo}
                onChange={setLogo}
                label=""
                helper="PNG, JPEG oder SVG — max. 2 MB."
              />
            </Card>

            <Card>
              <label className="block mb-3">
                <span
                  className="mb-1 block text-[11px] caps"
                  style={{ color: "var(--ink-3)" }}
                >
                  Gewicht (1–100)
                </span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={weight}
                  onChange={(e) => setWeight(Number(e.target.value))}
                  className="cs-input max-w-[120px] font-mono"
                />
                <p
                  className="mt-1 text-[12px]"
                  style={{ color: "var(--ink-3)" }}
                >
                  Niedrig = seltene Einblendung. Mittel (~50) = Standard. Hoch
                  = Headliner-Platzierung.
                </p>
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span
                    className="mb-1 block text-[11px] caps"
                    style={{ color: "var(--ink-3)" }}
                  >
                    Aktiv ab (optional)
                  </span>
                  <input
                    type="datetime-local"
                    value={activeFrom}
                    onChange={(e) => setActiveFrom(e.target.value)}
                    className="cs-input"
                  />
                </label>
                <label className="block">
                  <span
                    className="mb-1 block text-[11px] caps"
                    style={{ color: "var(--ink-3)" }}
                  >
                    Aktiv bis (optional)
                  </span>
                  <input
                    type="datetime-local"
                    value={activeUntil}
                    onChange={(e) => setActiveUntil(e.target.value)}
                    className="cs-input"
                  />
                </label>
              </div>
            </Card>

          </div>

          <aside aria-label="Vorschau und Status" className="space-y-4">
            <Card>
              <div
                className="caps text-[10.5px] mb-3"
                style={{ color: "var(--ink-3)" }}
              >
                Vorschau
              </div>
              <div
                className="mb-2 text-[11px] caps"
                style={{ color: "var(--ink-4)" }}
              >
                Startseite · Partner & Förderer
              </div>
              <div
                className="mb-4 overflow-hidden rounded-md"
                style={{ border: "1px solid var(--rule)" }}
              >
                <div
                  className="flex aspect-[3/2] items-center justify-center overflow-hidden"
                  style={{ background: "#f2f1ee" }}
                >
                  {logoSrc && (
                    <img
                      src={logoSrc}
                      alt=""
                      className="h-full w-full object-contain p-3"
                    />
                  )}
                </div>
                <div className="p-3">
                  <div
                    className="font-display truncate text-[14px] leading-tight"
                    style={{ color: "var(--ink)" }}
                  >
                    {name || "Sponsorname"}
                  </div>
                  <div
                    className="mt-1 line-clamp-2 min-h-[2.2em] text-[12px] leading-snug"
                    style={{ color: "var(--ink-3)" }}
                  >
                    {tagline || "Untertitel"}
                  </div>
                </div>
              </div>
              <div
                className="mb-2 text-[11px] caps"
                style={{ color: "var(--ink-4)" }}
              >
                Footer · Partner & Förderer
              </div>
              <div
                className="grid grid-cols-3 gap-2 rounded-md p-2"
                style={{
                  background: "var(--paper)",
                  border: "1px solid var(--rule)",
                }}
              >
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="flex aspect-[3/2] items-center justify-center overflow-hidden rounded-md"
                    style={{ background: "#f2f1ee" }}
                  >
                    {logoSrc && (
                      <img
                        src={logoSrc}
                        alt=""
                        className={`h-full w-full object-contain p-1.5 ${i === 1 ? "" : "opacity-60"}`}
                      />
                    )}
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <fieldset
                className="rounded-md p-3"
                style={{ border: "1px solid var(--rule-2)" }}
              >
                <legend
                  className="px-2 text-[10.5px] caps"
                  style={{ color: "var(--ink-3)" }}
                >
                  Status
                </legend>
                {(["active", "archived"] as const).map((s) => (
                  <label
                    key={s}
                    className="mb-1 flex min-h-8 cursor-pointer items-center gap-2 py-1 text-[13px]"
                  >
                    <input
                      type="radio"
                      name="status"
                      checked={status === s}
                      onChange={() => setStatus(s)}
                    />
                    {STATUS_LABEL[s]}
                  </label>
                ))}
              </fieldset>
            </Card>
            {error && (
              <div
                role="alert"
                className="rounded-md px-3 py-2 text-[12px]"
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
              className="w-full justify-center"
              disabled={saving}
            >
              {saving ? "Speichere…" : "Speichern"}
            </Button>
          </aside>
        </form>
      </div>
    </div>
  );
}
