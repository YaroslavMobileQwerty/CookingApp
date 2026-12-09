export interface PlanCardProps {
  // «Тиждень», «Рік».
  title: string;
  // The price that will be charged.
  price: string;
  // Next to a plain price: «на тиждень», «на рік». Not shown on the introductory offer.
  priceNote?: string;
  // The introductory offer, marked in pen: the regular price struck out, an arrow, the price
  // circled and this note, «за перший тиждень!». Without it the card is one row.
  offerNote?: string;
  // Struck out in pen: with `offerNote`, the regular price before the arrow; in a row, above the
  // price — on «Рік», 52 weeks of the weekly plan.
  regularPrice?: string;
  // Under the offer: «далі $2.99 щотижня».
  caption?: string;
  // In the row: «вигідніше на 74%».
  badge?: string;
  isSelected: boolean;
  onSelect: () => void;
  testID?: string;
}
