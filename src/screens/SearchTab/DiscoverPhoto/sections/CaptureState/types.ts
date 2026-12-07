export interface CaptureStateProps {
  // Without the camera: the explanation, «Обрати з галереї» and «Відкрити налаштування».
  isDenied: boolean;
  onShutter: () => void;
  onGallery: () => void;
  onOpenSettings: () => void;
}
