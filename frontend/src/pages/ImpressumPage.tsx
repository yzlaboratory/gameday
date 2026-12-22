import Footer from "../components/Footer";
import { pageTitle, usePageTitle } from "../utilities/pageTitle";

export default function ImpressumPage() {
  usePageTitle(pageTitle("Impressum"));
  return (
    <div className="flex flex-1 flex-col justify-start overflow-auto">
      <div className="mt-10 flex w-full flex-col gap-14 md:mt-16">
        <header className="flex flex-col gap-3 px-6 md:px-20">
          <h1
            className="section-eyebrow caps text-[13px] md:text-[14px]"
            style={{ color: "var(--ink-2)" }}
          >
            Impressum
          </h1>
        </header>

        <div className="grid grid-cols-1 gap-6 px-4 md:grid-cols-3 md:gap-8 md:px-20">
          <section
            className="cs-card flex flex-col gap-2 p-5"
            style={{ color: "var(--ink-2)" }}
          >
            <h2
              className="caps text-[11px]"
              style={{ color: "var(--ink-3)" }}
            >
              Verantwortlich
            </h2>
            <p className="text-[14px] leading-[1.6]">
              Yannik Zeyer
              <br />
              Zum Eisresch 36a
              <br />
              66822 Lebach
            </p>
          </section>

          <section
            className="cs-card flex flex-col gap-2 p-5"
            style={{ color: "var(--ink-2)" }}
          >
            <h2
              className="caps text-[11px]"
              style={{ color: "var(--ink-3)" }}
            >
              Kontakt
            </h2>
            <p className="text-[14px] leading-[1.6]">
              Telefon: 0151 2222 8048
              <br />
              E-Mail: vorstand@svthalexweiler.de
            </p>
          </section>

          <section
            className="cs-card flex flex-col gap-2 p-5"
            style={{ color: "var(--ink-2)" }}
          >
            <h2
              className="caps text-[11px]"
              style={{ color: "var(--ink-3)" }}
            >
              Redaktionell verantwortlich
            </h2>
            <p className="text-[14px] leading-[1.6]">
              Yannik Zeyer
              <br />
              Zum Eisresch 36a
              <br />
              66822 Lebach
            </p>
          </section>
        </div>

        <Footer />
      </div>
    </div>
  );
}
