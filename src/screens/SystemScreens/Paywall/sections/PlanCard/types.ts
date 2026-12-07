export interface PlanCardProps {
  // «Тиждень», «Рік».
  title: string;
  // Under the title: «$0.77 на тиждень замість $4.99», «потім $4.99 щотижня».
  caption?: string;
  // «−80% на перший тиждень», «вигідніше на 85%».
  badge?: string;
  // The regular price, crossed out above the charged one; absent when they are the same.
  regularPrice?: string;
  chargedPrice: string;
  // «за перший тиждень», «на рік».
  chargedNote: string;
  isSelected: boolean;
  onSelect: () => void;
  testID?: string;
}
