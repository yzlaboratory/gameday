import iglogo from "../assets/instagramwhite.svg";
import { formatDate } from "../utilities/format";

interface SocialMediaItem {
  media_url: string;
  media_type: string;
}

interface Props {
  imageUrl: string;
  caption: string;
  timestamp: string;
  permalink: string;
  type: string;
  children?: { data: SocialMediaItem[] };
}

function mediaItemKey(item: SocialMediaItem): string {
  return `${item.media_type}-${item.media_url}`;
}

function SocialCarousel({ items }: Readonly<{ items: SocialMediaItem[] }>) {
  return (
    <div className="hidescrollbar flex h-full snap-x snap-mandatory flex-row overflow-auto">
      {items.map((item) => {
        const key = mediaItemKey(item);
        if (item.media_type === "IMAGE") {
          return (
            <img
              key={key}
              src={item.media_url}
              alt=""
              loading="lazy"
              className="h-full min-w-full snap-start object-cover"
            />
          );
        }
        if (item.media_type === "VIDEO") {
          return (
            <video
              key={key}
              className="h-full min-w-full snap-start object-cover"
              muted
              loop
              playsInline
              autoPlay
            >
              <source src={item.media_url} />
            </video>
          );
        }
        return <div key={key} />;
      })}
    </div>
  );
}

function SocialMedia({
  type,
  imageUrl,
  album,
}: Readonly<{
  type: string;
  imageUrl: string;
  album?: { data: SocialMediaItem[] };
}>) {
  if (type === "IMAGE") {
    return (
      <img
        src={imageUrl}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    );
  }
  if (type === "VIDEO") {
    return (
      <video className="h-full w-full object-cover" muted loop playsInline autoPlay>
        <source src={imageUrl} />
      </video>
    );
  }
  if (type === "CAROUSEL_ALBUM" && album) {
    return <SocialCarousel items={album.data} />;
  }
  return null;
}

export default function Socialcard({
  imageUrl,
  caption,
  timestamp,
  permalink,
  type,
  children,
}: Readonly<Props>) {
  return (
    <a
      href={permalink}
      target="_blank"
      rel="noopener noreferrer"
      className="socialcard cs-tile cs-focus group relative flex w-full flex-col overflow-hidden no-underline"
      style={{ color: "var(--ink)" }}
    >
      <div className="aspect-video w-full overflow-hidden">
        <SocialMedia type={type} imageUrl={imageUrl} album={children} />
      </div>

      <div className="flex flex-col gap-2.5 p-4 md:p-5">
        <div className="flex items-center justify-between gap-2">
          <span
            className="font-mono text-[11.5px]"
            style={{ color: "var(--ink-3)" }}
          >
            {formatDate(timestamp)}
          </span>
          <span
            className="inline-flex h-7 w-7 items-center justify-center rounded-full"
            style={{
              background: "var(--paper-3)",
              border: "1px solid var(--rule-2)",
            }}
          >
            <img src={iglogo} alt="" className="h-3.5 w-3.5" />
          </span>
        </div>
        <p
          className="line-clamp-3 min-h-[4.65em] text-[13.5px] leading-[1.55]"
          style={{ color: "var(--ink-2)" }}
        >
          {caption}
        </p>
      </div>
    </a>
  );
}
