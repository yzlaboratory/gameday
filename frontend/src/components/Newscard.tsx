import { Link } from "react-router-dom";
import logo from "../assets/logo.svg";
import type { PublicNewsImage } from "../utilities/publicData";
import { formatDate } from "../utilities/format";

interface Props {
  title: string;
  tag: string;
  description: string;
  date: string;
  image: PublicNewsImage | null;
  path: string;
  variant?: "home" | "grid";
}

export default function Newscard({
  title,
  tag,
  description,
  date,
  image,
  path,
  variant = "grid",
}: Readonly<Props>) {
  const isHome = variant === "home";
  return (
    <Link
      to={"/news/" + path}
      className={`newscardcontainer cs-tile cs-focus group relative flex h-full w-full flex-col overflow-hidden no-underline ${isHome ? "xl:min-h-0 xl:flex-1" : ""}`}
      style={{ color: "var(--ink)" }}
    >
      <div
        className={
          isHome
            ? "relative aspect-video w-full overflow-hidden lg:aspect-square xl:aspect-auto xl:min-h-0 xl:flex-1"
            : "aspect-square w-full overflow-hidden 2xl:aspect-[9/10]"
        }
      >
        {image ? (
          <img
            src={image.src}
            srcSet={image.srcSet}
            sizes={
              isHome
                ? "(min-width: 1280px) 20vw, (min-width: 1024px) 50vw, 100vw"
                : "(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, 50vw"
            }
            alt=""
            loading="lazy"
            decoding="async"
            className={`${isHome ? "absolute inset-0 " : ""}h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]`}
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{ background: "var(--paper-3)" }}
          >
            <img src={logo} alt="" className="h-20 w-20" />
          </div>
        )}
      </div>

      <div
        className={
          isHome
            ? "flex flex-col gap-3 p-4 md:p-5"
            : "flex flex-1 flex-col gap-3 p-4 md:p-5"
        }
      >
        <div className="flex items-center gap-2">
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
            className="font-mono text-[11.5px]"
            style={{ color: "var(--ink-3)" }}
          >
            {formatDate(date)}
          </span>
        </div>

        <h3
          className="font-display line-clamp-2 min-h-[2.3em] text-[19px] leading-[1.15] md:text-[21px]"
          style={{ letterSpacing: "-0.012em", color: "var(--ink)" }}
        >
          {title}
        </h3>

        <p
          className="line-clamp-3 min-h-[4.65em] text-[13.5px] leading-[1.55]"
          style={{ color: "var(--ink-2)" }}
        >
          {description}
        </p>
      </div>
    </Link>
  );
}
