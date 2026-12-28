import type { ReactNode } from "react";

export interface PageHeaderProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  right,
  className = "",
}: Readonly<PageHeaderProps>) {
  return (
    <div className={`px-10 pt-10 pb-6 ${className}`.trim()}>
      {eyebrow && (
        <div className="section-eyebrow caps mb-3 text-[12px] md:text-[13px]">
          {eyebrow}
        </div>
      )}
      <div className="flex items-start justify-between gap-8">
        <div className="min-w-0 flex-1 max-w-[640px]">
          <h1 className="font-display text-[30px] leading-[1.1] md:text-[36px]">
            {title}
          </h1>
          {subtitle && (
            <p
              className="mt-3 text-[14.5px]"
              style={{ color: "var(--ink-2)", textWrap: "pretty" }}
            >
              {subtitle}
            </p>
          )}
        </div>
        {right && (
          <div className="flex items-center gap-2 shrink-0">{right}</div>
        )}
      </div>
    </div>
  );
}
