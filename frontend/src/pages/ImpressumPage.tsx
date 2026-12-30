import Footer from "../components/Footer";
import Skeleton from "../components/Skeleton";
import { pageTitle, usePageTitle } from "../utilities/pageTitle";
import {
  usePublicVorstand,
  type PublicVorstandMember,
} from "../utilities/publicData";

const CARD_CLASS = "cs-card flex flex-col gap-2 p-5";
const HEADING_CLASS = "caps text-[12px]";
const TEXT_CLASS = "text-[14px] leading-[1.6]";
const VORSTAND_PLACEHOLDER_ROWS = [
  "vorstand-placeholder-1",
  "vorstand-placeholder-2",
  "vorstand-placeholder-3",
  "vorstand-placeholder-4",
  "vorstand-placeholder-5",
  "vorstand-placeholder-6",
  "vorstand-placeholder-7",
  "vorstand-placeholder-8",
  "vorstand-placeholder-9",
  "vorstand-placeholder-10",
  "vorstand-placeholder-11",
  "vorstand-placeholder-12",
];

function VorstandDirectory({
  vorstand,
}: Readonly<{ vorstand: PublicVorstandMember[] | null }>) {
  if (vorstand === null) {
    return (
      <ul
        aria-hidden="true"
        className="flex flex-col gap-1 text-[14px] leading-[1.6]"
      >
        {VORSTAND_PLACEHOLDER_ROWS.map((rowKey) => (
          <li key={rowKey}>
            <Skeleton className="h-[22.4px] w-full" />
          </li>
        ))}
      </ul>
    );
  }
  if (vorstand.length === 0) {
    return (
      <p className={TEXT_CLASS}>Der Vorstand wird gerade aktualisiert.</p>
    );
  }
  return (
    <ul className="flex flex-col gap-1 text-[14px] leading-[1.6]">
      {vorstand.map((member) => (
        <li key={`${member.name}-${member.title}`}>
          {member.name}
          <span style={{ color: "var(--ink-3)" }}> – {member.title}</span>
        </li>
      ))}
    </ul>
  );
}

export default function ImpressumPage() {
  usePageTitle(pageTitle("Impressum"));
  const vorstand = usePublicVorstand();
  return (
    <div className="flex flex-1 flex-col justify-start overflow-auto">
      <div className="mt-10 flex w-full flex-col gap-12 md:mt-16 md:gap-16">
        <header className="flex flex-col gap-3 px-4 md:px-20">
          <h1
            className="section-eyebrow caps text-[13px] md:text-[14px]"
            style={{ color: "var(--ink-2)" }}
          >
            Impressum
          </h1>
          <p
            className="max-w-2xl text-[14px] leading-[1.6]"
            style={{ color: "var(--ink-3)" }}
          >
            Angaben gemäß § 5 Digitale-Dienste-Gesetz (DDG)
          </p>
        </header>

        <div className="grid grid-cols-1 gap-6 px-4 md:grid-cols-2 md:gap-8 md:px-20">
          <section className={CARD_CLASS} style={{ color: "var(--ink-2)" }}>
            <h2 className={HEADING_CLASS} style={{ color: "var(--ink-3)" }}>
              Anbieter
            </h2>
            <p className={TEXT_CLASS}>
              Sportverein Alemannia Thalexweiler e.V.
              <br />
              Alemaniastraße 21
              <br />
              66822 Lebach
              <br />
              Deutschland
            </p>
            <p className={TEXT_CLASS}>
              Vereinsregister: Amtsgericht Lebach, VR 3205
            </p>
          </section>

          <section className={CARD_CLASS} style={{ color: "var(--ink-2)" }}>
            <h2
              className={`${HEADING_CLASS} md:min-h-[33px] lg:min-h-0`}
              style={{ color: "var(--ink-3)" }}
            >
              Vertretungsberechtigter Vorstand
            </h2>
            <VorstandDirectory vorstand={vorstand} />
          </section>

          <section className={CARD_CLASS} style={{ color: "var(--ink-2)" }}>
            <h2 className={HEADING_CLASS} style={{ color: "var(--ink-3)" }}>
              Kontakt
            </h2>
            <p className={TEXT_CLASS}>
              Telefon: 0177 3448 469
              <br />
              E-Mail:{" "}
              <a
                href="mailto:vorstand@svthalexweiler.de"
                className="inline-block py-1 underline underline-offset-2"
                style={{ color: "var(--ink-2)" }}
              >
                vorstand@svthalexweiler.de
              </a>
            </p>
          </section>

          <section className={CARD_CLASS} style={{ color: "var(--ink-2)" }}>
            <h2 className={HEADING_CLASS} style={{ color: "var(--ink-3)" }}>
              Redaktionell verantwortlich
            </h2>
            <p className={TEXT_CLASS}>
              Yannik Zeyer
              <br />
              Zum Eisresch 36a
              <br />
              66822 Lebach
            </p>
            <p className={TEXT_CLASS}>
              Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV.
            </p>
          </section>
        </div>

        <Footer />
      </div>
    </div>
  );
}
