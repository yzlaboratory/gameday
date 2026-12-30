import type { ReactNode } from "react";

interface Props {
  text: string;
  padded?: boolean;
  action?: ReactNode;
}

export default function Frontpageheader({
  text,
  padded = true,
  action,
}: Readonly<Props>) {
  return (
    <div
      className={`mb-5 flex w-full items-center justify-between gap-3 md:mb-8 ${padded ? "px-4 md:px-20" : ""}`}
    >
      <h2
        className="section-eyebrow text-[12px] md:text-[13px]"
        style={{ color: "var(--ink-2)" }}
      >
        {text}
      </h2>
      {action}
    </div>
  );
}
