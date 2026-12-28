import Frontpageheader from "./Frontpageheader";
import Newscard from "./Newscard";
import { NewscardSkeleton } from "./NewsSection";
import Socialcard from "./Socialcard";
import { InstagramFollowCard } from "./SocialsSection";
import { usePublicInstagram, usePublicNews } from "../utilities/publicData";

const HOME_SOCIAL_LIMIT = 4;

export default function HomeSocialsNewsSection() {
  const links = usePublicInstagram();
  const news = usePublicNews();
  const posts = (links ?? []).slice(0, HOME_SOCIAL_LIMIT);
  const latestNews = news?.[0] ?? null;

  return (
    <section className="home-socials-news flex w-full flex-col">
      <div className="grid w-full grid-cols-1 gap-10 px-4 md:px-20 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:items-start xl:gap-8">
        <div className="socials flex min-w-0 flex-col">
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

        <div className="news flex min-w-0 flex-col">
          <Frontpageheader text="News" padded={false} />
          {news === null && <NewscardSkeleton />}
          {news !== null && latestNews === null && (
            <p className="text-sm" style={{ color: "var(--ink-3)" }}>
              Noch keine Neuigkeiten.
            </p>
          )}
          {latestNews !== null && (
            <Newscard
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
