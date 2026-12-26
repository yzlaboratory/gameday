import { MailIcon, PhoneIcon } from "./icons";

interface Props {
  name: string;
  title: string;
  mail: string;
  phone: string;
  imageSrc: string | null;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function Vorstandcard({
  name,
  title,
  mail,
  phone,
  imageSrc,
}: Readonly<Props>) {
  return (
    <article
      className="vorstandcard cs-tile group relative flex h-full w-full flex-col overflow-hidden"
      style={{ color: "var(--ink)" }}
    >
      <div className="aspect-square w-full overflow-hidden">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={`Foto ${name}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center"
            style={{ background: "var(--paper-3)" }}
          >
            <span
              className="font-display text-[40px]"
              style={{ color: "var(--ink-2)" }}
            >
              {initialsOf(name)}
            </span>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2 p-4">
        <h3
          className="font-display text-[16px] leading-[1.15]"
          style={{ letterSpacing: "-0.01em", color: "var(--ink)" }}
        >
          {name}
        </h3>
        <p className="caps text-[11px]" style={{ color: "var(--ink-3)" }}>
          {title}
        </p>
        <div className="mt-1 flex flex-col gap-1 text-[12px]">
          {mail && (
            <a
              href={`mailto:${mail}`}
              title={mail}
              className="cs-focus inline-flex items-center gap-1.5 truncate"
              style={{ color: "var(--ink-2)" }}
            >
              <MailIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{mail}</span>
            </a>
          )}
          {phone && (
            <a
              href={`tel:${phone.replace(/\s+/g, "")}`}
              className="cs-focus inline-flex items-center gap-1.5"
              style={{ color: "var(--ink-2)" }}
            >
              <PhoneIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{phone}</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
