import Skeleton from "@mui/material/Skeleton";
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

function NewscardSkeleton() {
  const bar = { bgcolor: "var(--paper-3)" };
  return (
    <div className="cs-tile flex h-full w-full flex-col overflow-hidden">
      <div className="aspect-video w-full overflow-hidden">
        <Skeleton variant="rectangular" className="!h-full !w-full" sx={bar} />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4 md:p-5">
        <div className="flex items-center gap-2">
          <Skeleton
            variant="rounded"
            width={76}
            height={22}
            sx={{ ...bar, borderRadius: "999px" }}
          />
          <Skeleton variant="text" width={64} sx={bar} />
        </div>
        <div className="flex flex-col gap-1">
          <Skeleton variant="text" width="90%" sx={bar} />
          <Skeleton variant="text" width="65%" sx={bar} />
        </div>
        <div className="flex flex-col gap-1">
          <Skeleton variant="text" width="100%" sx={bar} />
          <Skeleton variant="text" width="100%" sx={bar} />
          <Skeleton variant="text" width="70%" sx={bar} />
        </div>
      </div>
    </div>
  );
}

interface Props {
  newsItems: NewsItem[] | null;
}

export default function NewsSection({ newsItems }: Props) {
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
