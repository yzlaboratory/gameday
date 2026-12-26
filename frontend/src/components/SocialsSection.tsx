import { useEffect, useState } from "react";
import Frontpageheader from "./Frontpageheader";
import Skeleton from "./Skeleton";
import Socialcard from "./Socialcard";
import iglogo from "../assets/instagramwhite.svg";

const INSTAGRAM_URL = "https://www.instagram.com/sgthalexweileraschbach/";

interface SocialItem {
  media_url: string;
  caption: string;
  permalink: string;
  timestamp: string;
  media_type: string;
  media_product_type: string;
  children?: { data: Array<{ media_url: string; media_type: string }> };
}

function InstagramFollowCard() {
  return (
    <div className="w-full px-4 md:px-20">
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
          @sgthalexweileraschbach
          <span aria-hidden="true">→</span>
        </span>
      </a>
    </div>
  );
}

function InstagramFollowCardSkeleton() {
  return (
    <div className="w-full px-4 md:px-20">
      <div className="cs-tile flex w-fit max-w-full flex-col gap-3 p-5">
        <span className="flex items-center gap-2.5">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-[24px] w-[190px] max-w-[50vw]" />
        </span>
        <span className="flex flex-col gap-1 text-[13px] leading-[1.55]">
          <Skeleton className="h-[1.55em] w-[330px] max-w-[70vw] md:w-[430px]" />
          <Skeleton className="h-[1.55em] w-[220px] max-w-[60vw] md:hidden" />
        </span>
        <Skeleton className="h-[19.5px] w-[160px]" />
      </div>
    </div>
  );
}

export default function SocialsSection() {
  const [items, setItems] = useState<SocialItem[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/instagram")
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data: SocialItem[]) => {
        if (cancelled) return;
        setItems(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const posts = (items ?? []).slice(0, 6);

  return (
    <section className="socials flex w-full flex-col">
      <Frontpageheader text="Instagram" />
      {items === null && <InstagramFollowCardSkeleton />}
      {items !== null && posts.length === 0 && <InstagramFollowCard />}
      {posts.length > 0 && (
        <div className="grid w-full grid-cols-1 gap-4 px-4 sm:grid-cols-2 md:px-20 lg:grid-cols-3">
          {posts.map((item, index) => (
            <Socialcard
              key={item.permalink || `social-${index}`}
              imageUrl={item.media_url}
              caption={item.caption}
              permalink={item.permalink}
              timestamp={item.timestamp}
              type={item.media_type}
              productType={item.media_product_type}
              children={item.children}
            />
          ))}
        </div>
      )}
    </section>
  );
}
