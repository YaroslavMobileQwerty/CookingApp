const { getDefaultConfig } = require('expo/metro-config');
const { withUnistylesConfig } = require('react-native-unistyles/metro');

// Path aliases come from tsconfig.json `paths`; Expo's Metro config reads them.
module.exports = withUnistylesConfig(getDefaultConfig(__dirname));
