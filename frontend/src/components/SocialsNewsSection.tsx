import Frontpageheader from "./Frontpageheader";
import Newscard from "./Newscard";
import NewscardSkeleton from "./NewscardSkeleton";
import Socialcard from "./Socialcard";
import iglogo from "../assets/instagramwhite.svg";
import {
  usePublicInstagram,
  usePublicNews,
  type PublicSocialItem,
} from "../utilities/publicData";

const INSTAGRAM_URL = "https://www.instagram.com/sgthalexweileraschbach/";
const SOCIAL_LIMIT = 4;
const SEPARATE_SOCIAL_LIMIT = 5;
const NEWS_LIMIT = 6;
const NEWS_CARD_CLASS =
  "flex w-[calc((100%-1rem)/2)] min-w-0 lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)]";
const NEWS_SKELETON_KEYS = Array.from(
  { length: NEWS_LIMIT },
  (_, i) => `news-skeleton-${i}`,
);

function SocialPostCard({ item }: Readonly<{ item: PublicSocialItem }>) {
  return (
    <Socialcard
      imageUrl={item.media_url}
      caption={item.caption}
      permalink={item.permalink}
      timestamp={item.timestamp}
      type={item.media_type}
    >
      {item.children}
    </Socialcard>
  );
}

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
      <span className="text-[14px] leading-[1.55]" style={{ color: "var(--ink-2)" }}>
        Auf Instagram zeigen wir Fotos, Spielberichte und Termine aus dem
        Vereinsleben.
      </span>
      <span
        className="inline-flex items-center gap-1.5 text-[14px] font-medium"
        style={{ color: "var(--primary-2)" }}
      >
        <span>@sgthalexweileraschbach</span>
        <span aria-hidden="true">→</span>
      </span>
    </a>
  );
}

interface Props {
  layout?: "combined" | "separate";
}

export default function SocialsNewsSection({
  layout = "combined",
}: Readonly<Props>) {
  const items = usePublicInstagram();
  const news = usePublicNews();
  const allPosts = items ?? [];
  const latestNews = news?.[0] ?? null;

  if (layout === "separate") {
    const posts = allPosts.slice(0, SEPARATE_SOCIAL_LIMIT);
    return (
      <section className="socials-news flex w-full flex-col gap-10 md:gap-16">
        <div className="socials flex w-full flex-col">
          <Frontpageheader text="Instagram" />
          {posts.length === 0 && (
            <div className="w-full px-4 md:px-20">
              <InstagramFollowCard />
            </div>
          )}
          {posts.length > 0 && (
            <div className="grid w-full grid-cols-2 gap-4 px-4 md:px-20 lg:grid-cols-4 xl:grid-cols-5">
              {posts.map((item, index) => (
                <div
                  key={item.permalink || `social-${index}`}
                  className={
                    index === SEPARATE_SOCIAL_LIMIT - 1
                      ? "hidden min-w-0 xl:block"
                      : "min-w-0"
                  }
                >
                  <SocialPostCard item={item} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="news flex w-full flex-col">
          <Frontpageheader text="News" />
          {news === null && (
            <div className="flex w-full flex-wrap gap-4 px-4 md:px-20">
              {NEWS_SKELETON_KEYS.map((key) => (
                <div key={key} className={NEWS_CARD_CLASS}>
                  <NewscardSkeleton />
                </div>
              ))}
            </div>
          )}
          {news !== null && news.length === 0 && (
            <p className="px-4 text-sm md:px-20" style={{ color: "var(--ink-3)" }}>
              Noch keine Neuigkeiten.
            </p>
          )}
          {news !== null && news.length > 0 && (
            <div className="flex w-full flex-wrap gap-4 px-4 md:px-20">
              {news.slice(0, NEWS_LIMIT).map((item) => (
                <div key={item.path} className={NEWS_CARD_CLASS}>
                  <Newscard
                    title={item.title}
                    tag={item.tag}
                    description={item.short}
                    date={item.date}
                    image={item.image}
                    path={item.path}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  const posts = allPosts.slice(0, SOCIAL_LIMIT);

  return (
    <section className="socials-news flex w-full flex-col">
      <div className="grid w-full grid-cols-2 gap-4 px-4 md:px-20 lg:grid-cols-4 xl:grid-cols-5">
        <div className="socials col-span-2 flex min-w-0 flex-col lg:col-span-4 xl:col-span-4">
          <Frontpageheader text="Instagram" padded={false} />
          {posts.length === 0 && <InstagramFollowCard />}
          {posts.length > 0 && (
            <div className="grid w-full grid-cols-2 gap-4 lg:grid-cols-4">
              {posts.map((item, index) => (
                <SocialPostCard
                  key={item.permalink || `social-${index}`}
                  item={item}
                />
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
