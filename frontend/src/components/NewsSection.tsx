import Skeleton from "./Skeleton";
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

export function NewscardSkeleton({
  variant = "default",
}: Readonly<{ variant?: "default" | "home" }>) {
  const isHome = variant === "home";
  return (
    <div
      className={`cs-tile flex h-full w-full flex-col overflow-hidden ${isHome ? "xl:min-h-0 xl:flex-1" : ""}`}
    >
      <div
        className={
          isHome
            ? "relative aspect-video w-full overflow-hidden lg:aspect-square xl:aspect-auto xl:min-h-0 xl:flex-1"
            : "aspect-video w-full overflow-hidden"
        }
      >
        <Skeleton
          className={`${isHome ? "absolute inset-0 " : ""}h-full w-full rounded-none`}
        />
      </div>
      <div
        className={
          isHome
            ? "flex flex-col gap-3 p-4 md:p-5"
            : "flex flex-1 flex-col gap-3 p-4 md:p-5"
        }
      >
        <div className="flex items-center gap-2">
          <Skeleton className="h-[20.5px] w-[76px] rounded-full" />
          <Skeleton className="h-[18px] w-16" />
        </div>
        <div className="text-[19px] leading-[1.15] md:text-[21px]">
          <Skeleton className="h-[2.3em] w-full" />
        </div>
        <div className="text-[13.5px] leading-[1.55]">
          <Skeleton className="h-[4.65em] w-full" />
        </div>
      </div>
    </div>
  );
}

interface Props {
  newsItems: NewsItem[] | null;
}

export default function NewsSection({ newsItems }: Readonly<Props>) {
  const items = (newsItems ?? []).slice(0, 6);
  return (
    <section className="news flex w-full flex-col">
      {newsItems === null && (
        <div className="grid w-full grid-cols-1 gap-4 px-4 sm:grid-cols-2 md:px-20 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <NewscardSkeleton key={index} />
          ))}
        </div>
      )}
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
