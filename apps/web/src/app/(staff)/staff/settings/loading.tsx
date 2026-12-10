import {
  ListCardSkeleton,
  PageHeaderSkeleton,
  PageSkeleton,
} from "@/components/brand/page-skeleton";

export default function StaffSettingsLoading() {
  return (
    <PageSkeleton className="max-w-3xl">
      <PageHeaderSkeleton />
      <ListCardSkeleton title rows={2} />
      <ListCardSkeleton title rows={1} />
    </PageSkeleton>
  );
}
