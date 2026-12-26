import type { CSSProperties, ElementType, ReactNode } from "react";

export interface CardProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  as?: ElementType;
  padded?: boolean;
  "data-testid"?: string;
}

export function Card({
  children,
  className = "",
  style,
  as: Tag = "div",
  padded = true,
  "data-testid": testId,
}: Readonly<CardProps>) {
  return (
    <Tag
      className={`cs-card ${padded ? "p-5" : ""} ${className}`.trim()}
      style={style}
      data-testid={testId}
    >
      {children}
    </Tag>
  );
}
