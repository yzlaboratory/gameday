import Footer from "../components/Footer";
import HomeSocialsNewsSection from "../components/HomeSocialsNewsSection";
import LeagueStandingsSection from "../components/LeagueStandingsSection";
import NextFixturesSection from "../components/NextFixturesSection";
import PartnersSection from "../components/PartnersSection";
import TrainingSection from "../components/TrainingSection";
import VorstandSection from "../components/VorstandSection";
import { CLUB_NAME, usePageTitle } from "../utilities/pageTitle";

export default function HomePage() {
  usePageTitle(CLUB_NAME);

  return (
    <div className="flex flex-1 flex-col justify-start overflow-auto">
      <div className="mt-10 flex w-full flex-col gap-20 md:mt-16 md:gap-24">
        <h1 className="sr-only">{CLUB_NAME}</h1>
        <NextFixturesSection />
        <LeagueStandingsSection />
        <HomeSocialsNewsSection />
        <PartnersSection />
        <TrainingSection />
        <VorstandSection />
        <Footer />
      </div>
    </div>
  );
}
