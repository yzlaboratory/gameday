import { Link, useParams } from "react-router-dom";
import Footer from "../components/Footer";
import NewsDetail, { NewsDetailSkeleton } from "../components/NewsDetail";
import {
  usePublicNewsBySlug,
  type PublicNewsItem,
} from "../utilities/publicData";
import { formatDate } from "../utilities/format";
import { CLUB_NAME, pageTitle, usePageTitle } from "../utilities/pageTitle";

function titleForNews(data: PublicNewsItem | null | undefined): string {
  if (data === undefined) return CLUB_NAME;
  if (data === null) return pageTitle("Artikel nicht gefunden");
  return pageTitle(data.title);
}

export default function NewsDetailPage() {
  const { path = "" } = useParams<{ path: string }>();
  const data = usePublicNewsBySlug(path);
  usePageTitle(titleForNews(data));

  if (data === undefined) {
    return (
      <div className="flex flex-1 flex-col justify-start overflow-auto">
        <div className="flex w-full flex-col">
          <NewsDetailSkeleton />
          <Footer />
        </div>
      </div>
    );
  }

  if (data === null) {
    return (
      <div
        className="flex flex-1 flex-col items-center justify-center gap-3"
        style={{ color: "var(--ink-2)" }}
      >
        <p className="text-[14px]">Artikel nicht gefunden</p>
        <Link
          to="/news"
          className="cs-focus inline-flex min-h-11 items-center text-[14px] font-medium"
          style={{ color: "var(--primary-2)" }}
        >
          Zurück zu News
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col justify-start overflow-auto">
      <div className="flex w-full flex-col">
        <NewsDetail
          title={data.title}
          date={formatDate(data.date)}
          tag={data.tag}
          image={data.image}
          longHtml={data.longHtml}
        />
        <Footer />
      </div>
    </div>
  );
}
