import Frontpageheader from "./Frontpageheader";
import Newscard from "./Newscard";
import { NewscardSkeleton } from "./NewsSection";
import Socialcard from "./Socialcard";
import iglogo from "../assets/instagramwhite.svg";
import { usePublicInstagram, usePublicNews } from "../utilities/publicData";

const INSTAGRAM_URL = "https://www.instagram.com/sgthalexweileraschbach/";
const SOCIAL_LIMIT = 4;

function InstagramFollowCard() {
  return (
    <a
      href={INSTAGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="cs-tile cs-focus flex w-fit max-w-full flex-col gap-3 p-5 no-underline"
      style={{ color: "var(--ink)" }}
    >
      <span className="flex items-center gap-2.5">
        <span
          className="inline-flex h-8 w-8 items-center justify-center rounded-full"
          style={{
            background: "var(--paper-3)",
            border: "1px solid var(--rule-2)",
          }}
        >
          <img src={iglogo} alt="" className="h-4 w-4" />
        </span>
        <span className="font-display text-[16px]">Folge uns auf Instagram</span>
      </span>
      <span className="text-[13px] leading-[1.55]" style={{ color: "var(--ink-2)" }}>
        Auf Instagram zeigen wir Fotos, Spielberichte und Termine aus dem
        Vereinsleben.
      </span>
      <span
        className="inline-flex items-center gap-1.5 text-[13px] font-medium"
        style={{ color: "var(--primary-2)" }}
      >
        <span>@sgthalexweileraschbach</span>
        <span aria-hidden="true">→</span>
      </span>
    </a>
  );
}

export default function SocialsNewsSection() {
  const items = usePublicInstagram();
  const news = usePublicNews();
  const posts = (items ?? []).slice(0, SOCIAL_LIMIT);
  const latestNews = news?.[0] ?? null;

  return (
    <section className="socials-news flex w-full flex-col">
      <div className="grid w-full grid-cols-2 gap-4 px-4 md:px-20 lg:grid-cols-4 xl:grid-cols-5">
        <div className="socials col-span-2 flex min-w-0 flex-col lg:col-span-4 xl:col-span-4">
          <Frontpageheader text="Instagram" padded={false} />
          {posts.length === 0 && <InstagramFollowCard />}
          {posts.length > 0 && (
            <div className="grid w-full grid-cols-2 gap-4 lg:grid-cols-4">
              {posts.map((item, index) => (
                <Socialcard
                  key={item.permalink || `social-${index}`}
                  imageUrl={item.media_url}
                  caption={item.caption}
                  permalink={item.permalink}
                  timestamp={item.timestamp}
                  type={item.media_type}
                >
                  {item.children}
                </Socialcard>
              ))}
            </div>
          )}
        </div>

        <div className="latest-news col-span-2 flex min-w-0 flex-col lg:col-span-2 lg:col-start-2 xl:col-span-1 xl:col-start-5">
          <Frontpageheader text="News" padded={false} />
          {news === null && <NewscardSkeleton variant="home" />}
          {news !== null && latestNews === null && (
            <p className="text-sm" style={{ color: "var(--ink-3)" }}>
              Noch keine Neuigkeiten.
            </p>
          )}
          {latestNews !== null && (
            <Newscard
              variant="home"
              title={latestNews.title}
              tag={latestNews.tag}
              description={latestNews.short}
              date={latestNews.date}
              image={latestNews.image}
              path={latestNews.path}
            />
          )}
        </div>
      </div>
    </section>
  );
}
