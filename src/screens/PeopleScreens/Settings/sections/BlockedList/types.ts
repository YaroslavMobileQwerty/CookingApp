import type { BlockedPerson } from '~/shared/api/people';

export interface BlockedListProps {
  people: readonly BlockedPerson[] | undefined;
  isLoading: boolean;
  isError: boolean;
  isRetrying: boolean;
  onRetry: () => void;
  onUnblock: (person: BlockedPerson) => void;
  // The person whose «Розблокувати» is on its way.
  busyId: string | null;
}
