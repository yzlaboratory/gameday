import Footer from "../components/Footer";
import SocialsNewsSection from "../components/SocialsNewsSection";
import { pageTitle, usePageTitle } from "../utilities/pageTitle";

export default function NewsPage() {
  usePageTitle(pageTitle("News"));

  return (
    <div className="flex flex-1 flex-col justify-start overflow-auto">
      <h1 className="sr-only">News</h1>
      <div className="mt-10 flex w-full flex-col gap-12 md:mt-16 md:gap-16">
        <SocialsNewsSection layout="separate" />
        <Footer />
      </div>
    </div>
  );
}
