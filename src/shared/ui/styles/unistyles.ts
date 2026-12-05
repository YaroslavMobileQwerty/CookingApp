import { StyleSheet } from 'react-native-unistyles';

import { paperTheme } from './theme';

// v1 ships one light theme; token names are semantic so a second theme can be added later.
const appThemes = {
  paper: paperTheme,
};

type AppThemes = typeof appThemes;

declare module 'react-native-unistyles' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Unistyles' documented theme augmentation
  export interface UnistylesThemes extends AppThemes {}
}

StyleSheet.configure({
  themes: appThemes,
  settings: {
    initialTheme: 'paper',
  },
});
