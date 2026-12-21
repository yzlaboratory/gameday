import { useEffect } from "react";

export const CLUB_NAME = "SV Alemannia Thalexweiler";

export function pageTitle(topic?: string): string {
  return topic ? `${topic} – ${CLUB_NAME}` : CLUB_NAME;
}

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
