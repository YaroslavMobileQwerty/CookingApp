export interface AccountDetailsProps {
  email: string | null;
  // Names of the linked sign-ins, ready to show: «Apple, Пошта».
  methods: string;
  onSignOut: () => void;
  onDelete: () => void;
}
