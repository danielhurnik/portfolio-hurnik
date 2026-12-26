import { lazy, Suspense, type ComponentType } from "react";
import StatsLoading from "@/app/stats/loading";

/** Only the stats page uses next/dynamic, to load its charts on demand. */
export default function dynamic<Props extends object>(load: () => Promise<ComponentType<Props>>) {
  const Loaded = lazy(async () => ({ default: await load() })) as unknown as ComponentType<Props>;
  return function Dynamic(props: Props) {
    return (
      <Suspense fallback={<StatsLoading />}>
        <Loaded {...props} />
      </Suspense>
    );
  };
}
