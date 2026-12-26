import type { ReactNode } from "react";

export function Kbd({ children }: Readonly<{ children: ReactNode }>) {
  return <kbd>{children}</kbd>;
}
