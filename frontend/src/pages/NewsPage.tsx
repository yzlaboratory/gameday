import Footer from "../components/Footer";
import SocialsNewsSection from "../components/SocialsNewsSection";
import { pageTitle, usePageTitle } from "../utilities/pageTitle";

export default function NewsPage() {
  usePageTitle(pageTitle("News"));

  return (
    <div className="flex flex-1 flex-col justify-start overflow-auto">
      <div className="mt-10 flex w-full flex-col gap-12 md:mt-16 md:gap-16">
        <header className="flex flex-col gap-3 px-6 md:px-20">
          <h1
            className="section-eyebrow caps text-[13px] md:text-[14px]"
            style={{ color: "var(--ink-2)" }}
          >
            News
          </h1>
        </header>
        <SocialsNewsSection layout="separate" />
        <Footer />
      </div>
    </div>
  );
}
