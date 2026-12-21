import Footer from "../components/Footer";
import LeagueStandingsSection from "../components/LeagueStandingsSection";
import NewsSection from "../components/NewsSection";
import NextFixturesSection from "../components/NextFixturesSection";
import PartnersSection from "../components/PartnersSection";
import SocialsSection from "../components/SocialsSection";
import TrainingSection from "../components/TrainingSection";
import VorstandSection from "../components/VorstandSection";
import { usePublicNews } from "../utilities/publicData";
import { CLUB_NAME, usePageTitle } from "../utilities/pageTitle";

export default function HomePage() {
  usePageTitle(CLUB_NAME);
  const news = usePublicNews();
  const newsItems = news
    ? news.map((item) => ({
        path: item.path,
        title: item.title,
        tag: item.tag,
        short: item.short,
        date: item.date,
        image: item.image,
      }))
    : null;

  return (
    <div className="flex flex-1 flex-col justify-start overflow-auto">
      <div className="mt-10 flex w-full flex-col gap-20 md:mt-14 md:gap-24">
        <h1 className="sr-only">{CLUB_NAME}</h1>
        <NextFixturesSection />
        <LeagueStandingsSection />
        <PartnersSection />
        <SocialsSection />
        <TrainingSection />
        <NewsSection newsItems={newsItems} />
        <VorstandSection />
        <Footer />
      </div>
    </div>
  );
}
