import Frontpageheader from "./Frontpageheader";
import logo from "../assets/logo.svg";
import { orderSponsors, usePublicSponsors } from "../utilities/publicData";

export default function PartnersSection() {
  const allSponsors = usePublicSponsors();
  const sponsors = allSponsors
    ? orderSponsors(allSponsors).filter((sponsor) => sponsor.ImageUrl !== logo)
    : [];

  if (sponsors.length === 0) return null;

  return (
    <section className="partners flex w-full flex-col">
      <Frontpageheader text="Partner & Förderer" />
      <div className="grid w-full grid-cols-2 gap-3 px-4 sm:grid-cols-3 md:gap-4 md:px-20 lg:grid-cols-4">
        {sponsors.map((sponsor) => (
          <a
            key={sponsor.Name}
            href={sponsor.Link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Website von ${sponsor.Name}`}
            className="partnercard cs-tile cs-focus group flex h-full flex-col overflow-hidden no-underline"
            style={{ color: "var(--ink)" }}
          >
            <div
              className="flex h-24 w-full items-center justify-center px-4 py-3 md:h-28"
              style={{ background: "#f2f1ee" }}
            >
              <img
                src={sponsor.ImageUrl}
                alt={`Logo ${sponsor.Name}`}
                loading="lazy"
                decoding="async"
                className="max-h-full w-auto max-w-full object-contain"
              />
            </div>
            <div className="flex flex-1 flex-col gap-1 p-3 md:p-4">
              <h3 className="font-display text-[14px] leading-tight md:text-[15px]">
                {sponsor.Name}
              </h3>
              {sponsor.Title && (
                <p
                  className="text-[12px] leading-snug"
                  style={{ color: "var(--ink-3)" }}
                >
                  {sponsor.Title}
                </p>
              )}
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
