import Frontpageheader from "./Frontpageheader";
import Vorstandcard from "./Vorstandcard";
import { usePublicVorstand } from "../utilities/publicData";

export default function VorstandSection() {
  const members = usePublicVorstand();
  return (
    <section className="vorstand flex w-full flex-col">
      <Frontpageheader text="Vorstand" />
      {members !== null && members.length === 0 && (
        <p className="px-4 text-sm md:px-20" style={{ color: "var(--ink-3)" }}>
          Der Vorstand wird gerade aktualisiert.
        </p>
      )}
      {members !== null && members.length > 0 && (
        <div className="grid w-full grid-cols-1 gap-4 px-4 sm:grid-cols-2 md:px-20 lg:grid-cols-3 xl:grid-cols-4">
          {members.map((member) => (
            <Vorstandcard
              key={`${member.name}-${member.title}`}
              name={member.name}
              title={member.title}
              mail={member.mail}
              phone={member.phone}
              imageSrc={member.imageSrc}
            />
          ))}
        </div>
      )}
    </section>
  );
}
