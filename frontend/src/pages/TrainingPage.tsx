import Footer from "../components/Footer";
import TrainingSection from "../components/TrainingSection";
import { pageTitle, usePageTitle } from "../utilities/pageTitle";

export default function TrainingPage() {
  usePageTitle(pageTitle("Training"));
  return (
    <div className="flex flex-1 flex-col justify-start overflow-auto">
      <div className="mt-10 flex w-full flex-col gap-12 md:mt-16 md:gap-16">
        <header className="flex flex-col gap-3 px-4 md:px-20">
          <h1
            className="section-eyebrow caps text-[13px] md:text-[14px]"
            style={{ color: "var(--ink-2)" }}
          >
            Training
          </h1>
          <p
            className="max-w-3xl text-[14px] md:text-[15.5px]"
            style={{ color: "var(--ink-2)" }}
          >
            Hier finden Sie die wöchentlichen Trainingszeiten unserer
            Mannschaften. Bei Fragen können Sie die verantwortliche Trainerin
            oder den Trainer anrufen, per WhatsApp schreiben – oder einfach
            beim Training vorbeikommen und Hallo sagen.
          </p>
        </header>
        <TrainingSection hideHeading />
        <Footer />
      </div>
    </div>
  );
}
