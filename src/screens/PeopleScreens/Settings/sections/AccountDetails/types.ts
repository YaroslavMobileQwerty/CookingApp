export interface AccountDetailsProps {
  email: string | null;
  // Names of the linked sign-ins, ready to show: «Apple, Пошта».
  methods: string;
  // No account yet: «Увійти або створити акаунт» and «Видалити мої дані» only.
  isGuest?: boolean;
  // A guest's way to A4.
  onSignIn?: () => void;
  onSignOut: () => void;
  onDelete: () => void;
}
