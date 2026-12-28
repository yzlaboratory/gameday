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
    <div className={`px-4 pt-6 pb-5 md:px-10 md:pt-10 md:pb-6 ${className}`.trim()}>
      {eyebrow && (
        <div className="section-eyebrow caps mb-3 text-[12px] md:text-[13px]">
          {eyebrow}
        </div>
      )}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-8">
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
