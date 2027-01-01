import { Alert, Linking } from 'react-native';

/** Served from docs/ by GitHub Pages. */
const PRIVACY_POLICY_URL = 'https://aniketdev.github.io/expense-manager/privacy.html';

/** Opens the privacy policy in the browser. */
export function openPrivacyPolicy() {
  Linking.openURL(PRIVACY_POLICY_URL).catch(() =>
    Alert.alert('Could not open the privacy policy', `You can read it at ${PRIVACY_POLICY_URL}`),
  );
}
