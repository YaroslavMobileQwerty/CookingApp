import type { FeedActor } from '~/shared/api/people';

export interface BlockedListProps {
  people: readonly FeedActor[] | undefined;
  isLoading: boolean;
  isError: boolean;
  isRetrying: boolean;
  onRetry: () => void;
  onUnblock: (person: FeedActor) => void;
  // The person whose «Розблокувати» is on its way.
  busyId: string | null;
}
