import Frontpageheader from "./Frontpageheader";
import Socialcard from "./Socialcard";
import iglogo from "../assets/instagramwhite.svg";
import { usePublicInstagram } from "../utilities/publicData";

const INSTAGRAM_URL = "https://www.instagram.com/sgthalexweileraschbach/";
const CARD_CLASS =
  "w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)] min-[1800px]:w-[calc((100%-5rem)/6)]";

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
          <span>@sgthalexweileraschbach</span>
          <span aria-hidden="true">→</span>
        </span>
      </a>
    </div>
  );
}

export default function SocialsSection() {
  const items = usePublicInstagram();
  const posts = (items ?? []).slice(0, 6);

  return (
    <section className="socials flex w-full flex-col">
      <Frontpageheader text="Instagram" />
      {posts.length === 0 && <InstagramFollowCard />}
      {posts.length > 0 && (
        <div className="flex w-full flex-wrap justify-center gap-4 px-4 md:px-20">
          {posts.map((item, index) => (
            <div
              key={item.permalink || `social-${index}`}
              className={CARD_CLASS}
            >
              <Socialcard
                imageUrl={item.media_url}
                caption={item.caption}
                permalink={item.permalink}
                timestamp={item.timestamp}
                type={item.media_type}
              >
                {item.children}
              </Socialcard>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
