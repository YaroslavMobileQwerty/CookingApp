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
  // The regular price, struck out; only with `offerNote`.
  regularPrice?: string;
  // Under the offer: «далі $4.99 щотижня».
  caption?: string;
  // In the row: «вигідніше на 85%».
  badge?: string;
  isSelected: boolean;
  onSelect: () => void;
  testID?: string;
}
