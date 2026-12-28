import Skeleton from "./Skeleton";

interface Props {
  variant?: "home" | "grid";
}

export default function NewscardSkeleton({
  variant = "grid",
}: Readonly<Props>) {
  const isHome = variant === "home";
  return (
    <div
      className={`cs-tile flex h-full w-full flex-col overflow-hidden ${isHome ? "xl:min-h-0 xl:flex-1" : ""}`}
    >
      <div
        className={
          isHome
            ? "relative aspect-video w-full overflow-hidden lg:aspect-square xl:aspect-auto xl:min-h-0 xl:flex-1"
            : "aspect-square w-full overflow-hidden 2xl:aspect-[9/10]"
        }
      >
        <Skeleton
          className={`${isHome ? "absolute inset-0 " : ""}h-full w-full rounded-none`}
        />
      </div>
      <div
        className={
          isHome
            ? "flex flex-col gap-3 p-4 md:p-5"
            : "flex flex-1 flex-col gap-3 p-4 md:p-5"
        }
      >
        <div className="flex items-center gap-2">
          <Skeleton className="h-[20.5px] w-[76px] rounded-full" />
          <Skeleton className="h-[18px] w-16" />
        </div>
        <div className="text-[19px] leading-[1.15] md:text-[21px]">
          <Skeleton className="h-[2.3em] w-full" />
        </div>
        <div className="text-[13.5px] leading-[1.55]">
          <Skeleton className="h-[4.65em] w-full" />
        </div>
      </div>
    </div>
  );
}
