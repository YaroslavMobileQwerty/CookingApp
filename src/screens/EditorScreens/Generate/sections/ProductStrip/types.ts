export interface ProductStripProps {
  products: { key: string; name: string }[];
  onRemove: (key: string) => void;
}
