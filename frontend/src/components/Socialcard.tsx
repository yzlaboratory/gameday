import iglogo from "../assets/instagramwhite.svg";
import { formatDate } from "../utilities/format";

interface Props {
  imageUrl: string;
  caption: string;
  timestamp: string;
  permalink: string;
  type: string;
  productType: string;
  children?: { data: Array<{ media_url: string; media_type: string }> };
}

export default function Socialcard({
  imageUrl,
  caption,
  timestamp,
  permalink,
  type,
  children,
}: Props) {
  return (
    <a
      href={permalink}
      target="_blank"
      rel="noopener noreferrer"
      className="socialcard cs-tile cs-focus group relative flex w-full flex-col overflow-hidden no-underline"
      style={{ color: "var(--ink)" }}
    >
      <div className="aspect-video w-full overflow-hidden">
        {type === "IMAGE" ? (
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : type === "VIDEO" ? (
          <video className="h-full w-full object-cover" muted loop playsInline autoPlay>
            <source src={imageUrl} />
          </video>
        ) : type === "CAROUSEL_ALBUM" && children ? (
          <div className="hidescrollbar flex h-full snap-x snap-mandatory flex-row overflow-auto">
            {children.data.map((item, idx) =>
              item.media_type === "IMAGE" ? (
                <img
                  key={idx}
                  src={item.media_url}
                  alt=""
                  loading="lazy"
                  className="h-full min-w-full snap-start object-cover"
                />
              ) : item.media_type === "VIDEO" ? (
                <video
                  key={idx}
                  className="h-full min-w-full snap-start object-cover"
                  muted
                  loop
                  playsInline
                  autoPlay
                >
                  <source src={item.media_url} />
                </video>
              ) : (
                <div key={idx} />
              ),
            )}
          </div>
        ) : null}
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
