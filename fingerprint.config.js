/**
 * An update only reaches builds with the same native code, which Expo tells by a fingerprint of
 * the project. These don't change the native code, so they shouldn't ask for a new build.
 *
 * @type {import('@expo/fingerprint').Config}
 */
module.exports = {
  sourceSkips: ['PackageJsonScriptsAll', 'GitIgnore'],
};
