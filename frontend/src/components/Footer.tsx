import { Link } from "react-router-dom";
import { usePublicSponsors } from "../utilities/publicData";
import logo from "../assets/logo.svg";

export default function Footer() {
  const allSponsors = usePublicSponsors();
  const sponsorsLoading = allSponsors === null;
  const visibleSponsors = (allSponsors ?? []).filter(
    (sponsor) => sponsor.ImageUrl !== logo,
  );

  return (
    <footer
      className="rule-t mt-14 flex w-full flex-col gap-10 px-6 pt-10 pb-10 md:mt-20 md:gap-14 md:px-20 md:pt-16"
      style={{
        background:
          "linear-gradient(to bottom, transparent, color-mix(in oklab, var(--paper-2) 80%, transparent))",
        color: "var(--ink-2)",
      }}
    >
      {(sponsorsLoading || visibleSponsors.length > 0) && (
        <div className="flex flex-col gap-3">
          <span className="caps text-[12px]" style={{ color: "var(--ink-3)" }}>
            Partner &amp; Förderer
          </span>
          <div className="allsponsors grid w-full grid-cols-2 gap-2 min-[380px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 md:gap-3 lg:grid-cols-7">
            {sponsorsLoading
              ? Array.from({ length: 20 }).map((_, index) => (
                  <div
                    key={index}
                    aria-hidden="true"
                    className="relative aspect-[3/2] w-full overflow-hidden rounded-md"
                    style={{ background: "var(--paper-3)" }}
                  />
                ))
              : visibleSponsors.map((sponsor) => (
                  <a
                    key={sponsor.Name}
                    href={sponsor.Link}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Website von ${sponsor.Name}`}
                    title={sponsor.Name}
                    className="cs-focus relative aspect-[3/2] w-full overflow-hidden rounded-md transition-opacity duration-200 hover:opacity-85"
                    style={{ background: "#f2f1ee" }}
                  >
                    <img
                      src={sponsor.ImageUrl}
                      alt={`Logo ${sponsor.Name}`}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-contain p-1.5 md:p-2"
                    />
                  </a>
                ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
        <div className="flex flex-col gap-3">
          <Link
            to="/"
            className="cs-focus inline-flex items-center gap-2.5 select-none"
            style={{ color: "var(--ink)" }}
          >
            <img src={logo} alt="" className="h-8 w-8 rounded-md" />
            <span className="flex flex-col leading-[1.05]">
              <span className="text-[12px] font-semibold tracking-[0.04em]">
                SVALEMANNIA
              </span>
              <span
                className="text-[11px] tracking-[0.18em]"
                style={{ color: "var(--ink-3)" }}
              >
                THALEXWEILER
              </span>
            </span>
          </Link>
          <p
            className="text-[14px] leading-[1.55]"
            style={{ color: "var(--ink-3)" }}
          >
            Fußball, Gemeinschaft und Ehrenamt in Thalexweiler.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <span
            className="caps text-[12px]"
            style={{ color: "var(--ink-3)" }}
          >
            Adresse
          </span>
          <div
            className="informationcontainer flex flex-col text-[14px] leading-[1.6]"
            style={{ color: "var(--ink-2)" }}
          >
            <span>SV Alemannia Thalexweiler</span>
            <span>Alemaniastra&szlig;e 21</span>
            <span>66822 Lebach</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span
            className="caps text-[12px]"
            style={{ color: "var(--ink-3)" }}
          >
            Navigation
          </span>
          <nav
            className="flex flex-col text-[14px] leading-[1.9]"
            aria-label="Footer-Navigation"
          >
            <Link
              to="/"
              className="cs-focus hover:underline"
              style={{ color: "var(--ink-2)" }}
            >
              Startseite
            </Link>
            <Link
              to="/spiele"
              className="cs-focus hover:underline"
              style={{ color: "var(--ink-2)" }}
            >
              Spiele
            </Link>
            <Link
              to="/training"
              className="cs-focus hover:underline"
              style={{ color: "var(--ink-2)" }}
            >
              Training
            </Link>
            <Link
              to="/news"
              className="cs-focus hover:underline"
              style={{ color: "var(--ink-2)" }}
            >
              News
            </Link>
            <a
              className="cs-focus hover:underline"
              href="https://www.instagram.com/sgthalexweileraschbach/"
              style={{ color: "var(--ink-2)" }}
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram
            </a>
            <Link
              to="/Impressum"
              className="cs-focus hover:underline"
              style={{ color: "var(--ink-2)" }}
            >
              Impressum
            </Link>
            <Link
              to="/Datenschutzerklaerung"
              className="cs-focus hover:underline"
              style={{ color: "var(--ink-2)" }}
            >
              Datenschutzerkl&auml;rung
            </Link>
            <Link
              to="/admin"
              className="cs-focus hover:underline"
              style={{ color: "var(--ink-2)" }}
            >
              Anmeldung
            </Link>
          </nav>
        </div>
      </div>

      <div
        className="rule-t flex flex-col items-start justify-between gap-2 pt-6 text-[13px] md:flex-row md:items-center"
        style={{ color: "var(--ink-3)" }}
      >
        <span>&copy; {new Date().getFullYear()} SV Alemannia Thalexweiler</span>
        <span className="font-mono">svthalexweiler.de</span>
      </div>
    </footer>
  );
}
