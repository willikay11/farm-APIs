import { colorTokens, ColorTokenName, ThemeId } from './tokens.generated';

export * from './tokens.generated';

/** Flattens the theme-aware color tokens into one set of hex/rgba values for a given theme. */
export function colorsForTheme(
  themeId: ThemeId,
): Record<ColorTokenName, string> {
  const result = {} as Record<ColorTokenName, string>;
  for (const name of Object.keys(colorTokens) as ColorTokenName[]) {
    result[name] = colorTokens[name][themeId];
  }
  return result;
}
