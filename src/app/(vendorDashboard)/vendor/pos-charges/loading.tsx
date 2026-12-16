import FilterSkeleton from "@/src/components/Skeletons/common/FilterSkeleton";
import SkeletonBase from "@/src/components/Skeletons/common/SkeletonBase";
import TitleHeaderSkeleton from "@/src/components/Skeletons/common/TitleHeaderSkeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      <TitleHeaderSkeleton />
      <SkeletonBase className="h-24 w-full rounded-2xl" />
      <FilterSkeleton />
      <SkeletonBase className="h-64 w-full rounded-2xl" />
    </div>
  );
}
