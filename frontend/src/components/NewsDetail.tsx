import { Link } from "react-router-dom";
import Skeleton from "./Skeleton";
import type { PublicNewsImage } from "../utilities/publicData";

export function NewsDetailSkeleton() {
  return (
    <article
      aria-busy="true"
      data-testid="news-detail-skeleton"
      className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10 md:px-8 md:py-16"
    >
      <span className="sr-only">Artikel wird geladen …</span>
      <div className="inline-flex w-fit items-center gap-1.5 text-[14px] font-medium">
        <Skeleton className="h-[19.5px] w-32" />
      </div>
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-[20.5px] w-[88px] rounded-full" />
          <Skeleton className="h-[18px] w-[72px]" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-[32.2px] w-5/6 md:h-[43.7px]" />
          <Skeleton className="h-[32.2px] w-3/5 md:h-[43.7px]" />
        </div>
      </header>
      <div
        className="overflow-hidden rounded-xl"
        style={{ border: "1px solid var(--rule)", background: "var(--paper-2)" }}
      >
        <div className="aspect-video w-full">
          <Skeleton className="h-full w-full rounded-none" />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        {[100, 96, 92, 98, 84, 70].map((width) => (
          <Skeleton
            key={`line-${width}`}
            className="h-[26.4px] md:h-[28.9px]"
            style={{ width: `${width}%` }}
          />
        ))}
      </div>
    </article>
  );
}

interface Props {
  title: string;
  date: string;
  tag: string;
  image: PublicNewsImage | null;
  longHtml: string;
}

export default function NewsDetail({
  title,
  date,
  tag,
  image,
  longHtml,
}: Readonly<Props>) {
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10 md:px-8 md:py-16">
      <Link
        to="/news"
        className="cs-focus inline-flex min-h-11 w-fit items-center gap-1.5 text-[14px] font-medium"
        style={{ color: "var(--primary-2)" }}
      >
        <span aria-hidden="true">←</span> Zurück zu News
      </Link>
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <span
            className="chip"
            style={{
              background: "oklch(0.55 0.17 262 / 0.2)",
              color: "var(--primary-2)",
            }}
          >
            <span
              className="chip-dot"
              style={{ background: "var(--primary)" }}
            />
            {tag}
          </span>
          <span
            className="font-mono text-[13px]"
            style={{ color: "var(--ink-3)" }}
          >
            {date}
          </span>
        </div>
        <h1
          className="text-[28px] leading-[1.15] font-semibold md:text-[38px]"
          style={{ letterSpacing: "-0.02em", color: "var(--ink)" }}
        >
          {title}
        </h1>
      </header>

      {image && (
        <div
          className="overflow-hidden rounded-xl"
          style={{ border: "1px solid var(--rule)", background: "var(--paper-2)" }}
        >
          <img
            src={image.src}
            srcSet={image.srcSet}
            sizes="(min-width: 768px) 720px, 100vw"
            alt=""
            className="aspect-video w-full object-cover"
          />
        </div>
      )}

      <div
        className="article-body"
        style={{ color: "var(--ink-2)" }}
        dangerouslySetInnerHTML={{ __html: longHtml }}
      />
    </article>
  );
}
