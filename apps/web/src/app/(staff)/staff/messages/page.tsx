import { EmptyState } from "@/components/brand/empty-state";

/**
 * Nothing open yet. Only seen from `lg` up - below that the shell shows the
 * inbox list in this pane's place.
 */
export default function StaffMessagesPage() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <EmptyState
        bare
        illustration="korero"
        title="Choose a conversation"
        description="Pick one from the list to read and reply, or start a new message."
      />
    </div>
  );
}
