const {
  AndroidConfig,
  withAndroidColors,
  withAndroidColorsNight,
  withAndroidStyles,
} = require('expo/config-plugins');

const { assignColorValue } = AndroidConfig.Colors;
const { assignStylesValue, getAppThemeGroup } = AndroidConfig.Styles;

/**
 * Sets the colour of Android's own controls, such as alert buttons, the date picker and the text
 * cursor. Use the theme's `accent` from src/constants/theme.ts.
 *
 * @param {{ light: string; dark: string }} colors
 */
module.exports = function withAndroidAccent(config, { light, dark }) {
  config = withAndroidColors(config, (config) => {
    config.modResults = assignColorValue(config.modResults, { name: 'colorAccent', value: light });
    return config;
  });
  config = withAndroidColorsNight(config, (config) => {
    config.modResults = assignColorValue(config.modResults, { name: 'colorAccent', value: dark });
    return config;
  });
  return withAndroidStyles(config, (config) => {
    config.modResults = assignStylesValue(config.modResults, {
      add: true,
      parent: getAppThemeGroup(),
      name: 'colorAccent',
      value: '@color/colorAccent',
    });
    return config;
  });
};
