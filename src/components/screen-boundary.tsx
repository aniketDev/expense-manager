import { useRouter } from 'expo-router';
import { Component, type ReactElement, type ReactNode } from 'react';

import { ErrorScreen } from '@/components/error-screen';

/** The screens that show Home, where "Go to Home" would lead nowhere. */
const HOME_ROUTES = ['(tabs)', '(home)', 'index'];

type Props = { isHome: boolean; children: ReactNode };

/** Shows the error screen in place of a screen that breaks, so that the rest keeps working. */
class ScreenBoundary extends Component<Props, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  retry = () => this.setState({ hasError: false });

  render() {
    if (!this.state.hasError) return this.props.children;
    return <BrokenScreen isHome={this.props.isHome} onRetry={this.retry} />;
  }
}

function BrokenScreen({ isHome, onRetry }: { isHome: boolean; onRetry: () => void }) {
  const router = useRouter();

  return (
    <ErrorScreen
      subject="This page"
      onRetry={onRetry}
      onGoHome={isHome ? undefined : () => router.dismissTo('/')}
    />
  );
}

/** For the `screenLayout` of every navigator. */
export function screenBoundary({
  route,
  children,
}: {
  route: { name: string };
  children: ReactElement;
}) {
  return <ScreenBoundary isHome={HOME_ROUTES.includes(route.name)}>{children}</ScreenBoundary>;
}
