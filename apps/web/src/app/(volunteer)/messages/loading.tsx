import { PageHeaderSkeleton, PageSkeleton } from "@/components/brand/page-skeleton";
import { MessagesSkeleton } from "./skeleton";

export default function MessagesLoading() {
  return (
    <PageSkeleton className="mx-auto max-w-3xl">
      <PageHeaderSkeleton />
      <MessagesSkeleton />
    </PageSkeleton>
  );
}
