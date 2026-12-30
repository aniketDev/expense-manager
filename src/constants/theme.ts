/**
 * Design System Theme
 *
 * All color tokens are defined here for both light and dark modes.
 * Components should reference these tokens via `useTheme()` instead
 * of hardcoding hex values.
 *
 * Soft lavender on warm off-white, or on charcoal in dark mode. `primary` is a pastel for fills,
 * always with `onPrimary` on top; for text, icons and outlines use `accent`, which is readable
 * on every background.
 */

export const Colors = {
  light: {
    // ─── Text ────────────────────────────────────────────
    text: '#1b1f33',
    textSecondary: '#5f6373',
    textMuted: '#686c7e',
    textInverse: '#ffffff',

    // ─── Backgrounds ─────────────────────────────────────
    background: '#f6f5f1',
    backgroundElement: '#ebe7f8',
    backgroundSelected: '#ebe7f8',
    backgroundCard: '#ffffff',

    // ─── Primary (Deep Indigo) ───────────────────────────
    primary: '#c3b9f0',
    primaryContainer: '#d3cbf5',
    primaryLight: '#ebe7f8',
    onPrimary: '#2b2550',
    onPrimaryContainer: '#2b2550',

    // ─── Secondary (Teal) ────────────────────────────────
    secondary: '#5d55a0',
    secondaryContainer: '#e3dcfa',
    onSecondary: '#ffffff',
    onSecondaryContainer: '#3e3778',

    // ─── Accent / Tertiary ───────────────────────────────
    accent: '#5d55a0',
    accentLight: '#e3dcfa',

    // ─── Surface ─────────────────────────────────────────
    surface: '#f6f5f1',
    surfaceContainer: '#ebe9e2',
    surfaceContainerHigh: '#e2e0d8',
    surfaceContainerHighest: '#e6e4dc',
    surfaceTint: '#5d55a0',
    onSurface: '#1b1f33',
    onSurfaceVariant: '#5f6373',
    inverseSurface: '#33333a',
    inverseOnSurface: '#f6f5f3',

    // ─── Semantic ────────────────────────────────────────
    error: '#b3343c',
    /** Text about a budget that is nearly used. */
    budgetNearText: '#875a06',
    /** Behind a sheet, over the rest of the screen. */
    scrim: 'rgba(0, 0, 0, 0.5)',
    errorContainer: '#fbdcd9',
    onError: '#ffffff',
    onErrorContainer: '#7d1d25',
    success: '#5d55a0',
    successContainer: '#e3dcfa',
    warning: '#8f5d08',
    warningContainer: '#fbe7bd',

    // ─── Borders & Outlines ──────────────────────────────
    border: '#d5d2c9',
    outline: '#74788a',
    outlineVariant: '#d5d2c9',

    // ─── Icons ───────────────────────────────────────────
    iconDefault: '#1b1f33',
    iconAccent: '#5d55a0',

    // ─── Progress / Charts ───────────────────────────────
    progressBackground: 'rgba(255, 255, 255, 0.45)',
    progressFill: '#8478c8',
    progressFillGroup: '#a79be0',
    progressBackgroundGroup: '#e6e4dc',

    // ─── Card overlays (for the balance card) ────────────
    cardOverlay: 'rgba(255, 255, 255, 0.1)',

    // ─── Shadows ─────────────────────────────────────────
    shadow: '#3c3219',

    // ─── Home's budget card ──────────────────────────────
    hero: '#d3cbf5',
    heroDeep: '#c3b9ef',
    onHero: '#2b2550',
    heroBar: '#6558ae',
    heroStub: '#b0a5e2',
    heroSun: '#ffe9a8',
    heroGlow: 'rgba(255, 255, 255, 0.55)',

    // ─── Raised button edge, and budget bars ─────────────
    primaryEdge: '#9d90da',
    errorEdge: '#86222a',
    budgetUnder: '#7266b8',
    budgetNear: '#a8740f',
    budgetOver: '#c9453f',
    budgetOutline: '#8a877c',

    // ─── Monthly trend bars ──────────────────────────────
    trendBar: '#8d89a3',
    trendBarSelected: '#5d55a0',
  },

  dark: {
    // ─── Text ────────────────────────────────────────────
    text: '#f6f5f3',
    textSecondary: '#b9bac6',
    textMuted: '#acadb9',
    textInverse: '#231e40',

    // ─── Backgrounds ─────────────────────────────────────
    background: '#2c2c2e',
    backgroundElement: '#4a4659',
    backgroundSelected: '#4a4659',
    backgroundCard: '#3e3e41',

    // ─── Primary (Deep Indigo) ───────────────────────────
    primary: '#b9afe8',
    primaryContainer: '#b9afe8',
    primaryLight: '#4a4659',
    onPrimary: '#231e40',
    onPrimaryContainer: '#231e40',

    // ─── Secondary (Teal) ────────────────────────────────
    secondary: '#c3baf0',
    secondaryContainer: '#514c70',
    onSecondary: '#231e40',
    onSecondaryContainer: '#e6e0fb',

    // ─── Accent / Tertiary ───────────────────────────────
    accent: '#c3baf0',
    accentLight: '#514c70',

    // ─── Surface ─────────────────────────────────────────
    surface: '#2c2c2e',
    surfaceContainer: '#404044',
    surfaceContainerHigh: '#4b4b4f',
    surfaceContainerHighest: '#5b5b61',
    surfaceTint: '#c3baf0',
    onSurface: '#f6f5f3',
    onSurfaceVariant: '#b9bac6',
    inverseSurface: '#f6f5f3',
    inverseOnSurface: '#2c2c2e',

    // ─── Semantic ────────────────────────────────────────
    error: '#ff9f97',
    /** Text about a budget that is nearly used. */
    budgetNearText: '#f6d58a',
    /** Behind a sheet, over the rest of the screen. */
    scrim: 'rgba(0, 0, 0, 0.5)',
    errorContainer: '#6b3436',
    onError: '#4a1013',
    onErrorContainer: '#ffdcd9',
    success: '#c3baf0',
    successContainer: '#514c70',
    warning: '#f0bc5a',
    warningContainer: '#5c4720',

    // ─── Borders & Outlines ──────────────────────────────
    border: '#5b5b61',
    outline: '#9a9ba8',
    outlineVariant: '#5b5b61',

    // ─── Icons ───────────────────────────────────────────
    iconDefault: '#f6f5f3',
    iconAccent: '#c3baf0',

    // ─── Progress / Charts ───────────────────────────────
    progressBackground: 'rgba(255, 255, 255, 0.4)',
    progressFill: '#7266b8',
    progressFillGroup: '#b9afe8',
    progressBackgroundGroup: '#5b5b61',

    // ─── Card overlays (for the balance card) ────────────
    cardOverlay: 'rgba(255, 255, 255, 0.08)',

    // ─── Shadows ─────────────────────────────────────────
    shadow: '#000000',

    // ─── Home's budget card ──────────────────────────────
    hero: '#b9afe8',
    heroDeep: '#a99ddf',
    onHero: '#231e40',
    heroBar: '#54489a',
    heroStub: '#9a8ed2',
    heroSun: '#fff0c2',
    heroGlow: 'rgba(255, 255, 255, 0.55)',

    // ─── Raised button edge, and budget bars ─────────────
    primaryEdge: '#8a7dc6',
    errorEdge: '#c9706a',
    budgetUnder: '#b9afe8',
    budgetNear: '#f6d58a',
    budgetOver: '#ffa8a0',
    budgetOutline: '#8e8e96',

    // ─── Monthly trend bars ──────────────────────────────
    trendBar: '#92929a',
    trendBarSelected: '#b9afe8',
  },
} as const;

export type Theme = (typeof Colors)[keyof typeof Colors];

/** Font families, embedded in the app through `app.json`. Set the weight with `fontWeight`. */
export const Fonts = {
  body: 'Nunito',
  /** Titles and large amounts. */
  heading: 'Baloo 2',
} as const;
