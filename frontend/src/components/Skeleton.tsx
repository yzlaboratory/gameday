import type { CSSProperties } from "react";

interface Props {
  className?: string;
  style?: CSSProperties;
}

export default function Skeleton({ className = "", style }: Readonly<Props>) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton ${className}`.trim()}
      style={style}
    />
  );
}
