import Frontpageheader from "./Frontpageheader";
import Newscard from "./Newscard";
import type { PublicNewsImage } from "../utilities/publicData";

export interface NewsItem {
  path: string;
  title: string;
  tag: string;
  short: string;
  date: string;
  image: PublicNewsImage | null;
}

interface Props {
  newsItems: NewsItem[] | null;
}

export default function NewsSection({ newsItems }: Props) {
  const items = (newsItems ?? []).slice(0, 6);
  return (
    <section className="news flex w-full flex-col">
      <Frontpageheader text="Alemannia News" />
      {newsItems !== null && items.length === 0 && (
        <p className="px-4 text-sm md:px-20" style={{ color: "var(--ink-3)" }}>
          Noch keine Neuigkeiten.
        </p>
      )}
      {items.length > 0 && (
        <div className="grid w-full grid-cols-1 gap-4 px-4 sm:grid-cols-2 md:px-20 lg:grid-cols-3">
          {items.map((item) => (
            <Newscard
              key={item.path}
              title={item.title}
              tag={item.tag}
              description={item.short}
              date={item.date}
              image={item.image}
              path={item.path}
            />
          ))}
        </div>
      )}
    </section>
  );
}
