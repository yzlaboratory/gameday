import Frontpageheader from "./Frontpageheader";
import CarouselRail from "./CarouselRail";
import Vorstandcard from "./Vorstandcard";
import { usePublicVorstand } from "../utilities/publicData";

const ITEM_CLASS =
  "w-full sm:w-[calc((100%-0.75rem)/2)] md:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]";
const GRID_CLASS =
  "grid w-full grid-cols-1 gap-4 px-4 sm:grid-cols-2 md:px-20 lg:grid-cols-3 xl:grid-cols-4";

export default function VorstandSection() {
  const members = usePublicVorstand();
  if (members === null) return null;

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
