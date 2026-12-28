import Frontpageheader from "./Frontpageheader";
import CarouselRail from "./CarouselRail";
import Skeleton from "./Skeleton";
import logo from "../assets/logo.svg";
import { usePublicSponsors } from "../utilities/publicData";

const ITEM_CLASS =
  "w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.5rem)/3)] md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)]";
const GRID_CLASS =
  "grid w-full grid-cols-2 gap-3 px-4 sm:grid-cols-3 md:gap-4 md:px-20 lg:grid-cols-4";
const CARD_TITLE_CLASS =
  "font-display line-clamp-2 min-h-[2.5em] text-[14px] leading-tight md:text-[15px]";
const CARD_TAGLINE_CLASS =
  "line-clamp-2 min-h-[2.75em] text-[13px] leading-snug";

const PARTNER_SKELETONS = Array.from({ length: 4 }).map((_, index) => (
  <div
    key={index}
    className="cs-tile group flex h-full w-full flex-col overflow-hidden"
  >
    <div className="relative aspect-[3/2] w-full overflow-hidden">
      <Skeleton className="absolute inset-0 h-full w-full rounded-none" />
    </div>
    <div className="flex flex-1 flex-col gap-1 p-3 md:p-4">
      <Skeleton className="h-[35px] w-3/4 md:h-[37.5px]" />
      <Skeleton className="h-[35.75px] w-1/2" />
    </div>
  </div>
));

export default function PartnersSection() {
  const allSponsors = usePublicSponsors();

  if (allSponsors === null) {
    return (
      <section className="partners flex w-full flex-col">
        <Frontpageheader text="Partner & Förderer" />
        <CarouselRail
          label="Partner & Förderer"
          items={PARTNER_SKELETONS}
          itemClassName={ITEM_CLASS}
          gridClassName={GRID_CLASS}
          autoAdvanceMs={6000}
        />
      </section>
    );
  }

  const sponsors = allSponsors.filter((sponsor) => sponsor.ImageUrl !== logo);
  if (sponsors.length === 0) return null;

  const cards = sponsors.map((sponsor) => (
    <a
      key={sponsor.Name}
      href={sponsor.Link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Website von ${sponsor.Name}`}
      className="partnercard cs-tile cs-focus group flex h-full w-full flex-col overflow-hidden no-underline"
      style={{ color: "var(--ink)" }}
    >
      <div
        className="relative aspect-[3/2] w-full overflow-hidden"
        style={{ background: "#f2f1ee" }}
      >
        <img
          src={sponsor.ImageUrl}
          alt={`Logo ${sponsor.Name}`}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-contain p-2 md:p-3"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 md:p-4">
        <h3 className={CARD_TITLE_CLASS} title={sponsor.Name}>
          {sponsor.Name}
        </h3>
        <p className={CARD_TAGLINE_CLASS} style={{ color: "var(--ink-3)" }}>
          {sponsor.Title}
        </p>
      </div>
    </a>
  ));

  return (
    <section className="partners flex w-full flex-col">
      <Frontpageheader text="Partner & Förderer" />
      <CarouselRail
        label="Partner & Förderer"
        items={cards}
        itemClassName={ITEM_CLASS}
        gridClassName={GRID_CLASS}
        autoAdvanceMs={6000}
      />
    </section>
  );
}
