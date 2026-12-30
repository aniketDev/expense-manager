/**
 * Adds to app.json what differs between this computer and Expo's build service. Git ignores
 * google-services.json, so builds there get it from a file variable (see eas.json).
 */
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
});
