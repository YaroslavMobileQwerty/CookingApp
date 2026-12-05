import { Caveat_500Medium } from '@expo-google-fonts/caveat/500Medium';
import { Caveat_700Bold } from '@expo-google-fonts/caveat/700Bold';
import { Literata_400Regular } from '@expo-google-fonts/literata/400Regular';
import { Literata_400Regular_Italic } from '@expo-google-fonts/literata/400Regular_Italic';
import { Literata_600SemiBold } from '@expo-google-fonts/literata/600SemiBold';
import { Literata_700Bold } from '@expo-google-fonts/literata/700Bold';

import { fontFamilies } from './tokens';

// Only the six faces the theme uses, imported one by one so the other weights stay out of the
// bundle. Registered under the family names that `theme.fonts` points to.
export const FONT_SOURCES = {
  [fontFamilies.literataRegular]: Literata_400Regular,
  [fontFamilies.literataSemiBold]: Literata_600SemiBold,
  [fontFamilies.literataBold]: Literata_700Bold,
  [fontFamilies.literataItalic]: Literata_400Regular_Italic,
  [fontFamilies.caveatMedium]: Caveat_500Medium,
  [fontFamilies.caveatBold]: Caveat_700Bold,
};
