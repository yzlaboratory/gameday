import Frontpageheader from "./Frontpageheader";
import CarouselRail from "./CarouselRail";
import Skeleton from "./Skeleton";
import Vorstandcard from "./Vorstandcard";
import { usePublicVorstand } from "../utilities/publicData";

const ITEM_CLASS =
  "w-[78vw] sm:w-[calc((100%-0.75rem)/2)] md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)]";
const GRID_CLASS =
  "grid w-full grid-cols-1 gap-4 px-4 sm:grid-cols-2 md:grid-cols-3 md:px-20 lg:grid-cols-4 xl:grid-cols-5";

const VORSTAND_SKELETONS = Array.from({ length: 4 }).map((_, index) => (
  <div
    key={index}
    className="cs-tile group relative flex h-full w-full flex-col overflow-hidden"
  >
    <div className="aspect-[4/3] w-full overflow-hidden">
      <Skeleton className="h-full w-full rounded-none" />
    </div>
    <div className="flex flex-col gap-2 p-3">
      <Skeleton className="h-[18.4px] w-3/5" />
      <Skeleton className="h-[16.5px] w-2/5" />
      <div className="mt-1 flex flex-col gap-1">
        <Skeleton className="h-[18px] w-4/5" />
        <Skeleton className="h-[18px] w-1/2" />
      </div>
    </div>
  </div>
));

export default function VorstandSection() {
  const members = usePublicVorstand();

  if (members === null) {
    return (
      <section className="vorstand flex w-full flex-col">
        <Frontpageheader text="Vorstand" />
        <CarouselRail
          label="Vorstand"
          items={VORSTAND_SKELETONS}
          itemClassName={ITEM_CLASS}
          gridClassName={GRID_CLASS}
        />
      </section>
    );
  }

  const cards = members.map((member) => (
    <Vorstandcard
      key={`${member.name}-${member.title}`}
      name={member.name}
      title={member.title}
      mail={member.mail}
      phone={member.phone}
      imageSrc={member.imageSrc}
    />
  ));

  return (
    <section className="vorstand flex w-full flex-col">
      <Frontpageheader text="Vorstand" />
      {members.length === 0 ? (
        <p className="px-4 text-sm md:px-20" style={{ color: "var(--ink-3)" }}>
          Der Vorstand wird gerade aktualisiert.
        </p>
      ) : (
        <CarouselRail
          label="Vorstand"
          items={cards}
          itemClassName={ITEM_CLASS}
          gridClassName={GRID_CLASS}
        />
      )}
    </section>
  );
}
