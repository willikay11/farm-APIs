import * as fs from 'fs';
import * as path from 'path';
import { colorTokens, typography, spacing, radius, size, shadow } from './tokens.generated';
import { colorsForTheme } from './index';

const tokensJsonPath = path.join(__dirname, '..', '..', '..', 'design', 'tokens.json');
const rawTokensJson = JSON.parse(fs.readFileSync(tokensJsonPath, 'utf8'));

describe('generated tokens', () => {
  it('captures every color token from design/tokens.json', () => {
    expect(Object.keys(colorTokens).length).toBe(
      rawTokensJson.color.tokens.length,
    );
  });

  it('keeps hex/rgba values exactly as the design system defines them', () => {
    expect(colorTokens.primary).toEqual({ light: '#0f766e', dark: '#34d399' });
  });

  it('flattens colors for a given theme', () => {
    const light = colorsForTheme('light');
    const dark = colorsForTheme('dark');
    expect(light.primary).toBe('#0f766e');
    expect(dark.primary).toBe('#34d399');
  });

  it('converts type styles to plain dp numbers, not CSS px strings', () => {
    expect(typography['figure-display']).toEqual({
      fontSize: 57,
      lineHeight: 64,
      fontWeight: 800,
    });
  });

  it('converts spacing, radius and size tokens to plain dp numbers', () => {
    expect(spacing['space-4']).toBe(16);
    expect(radius['radius-full']).toBe(9999);
    expect(size['touch-field']).toBe(64);
  });

  it('keeps shadow tokens as raw CSS strings (no RN shadow-prop guessing)', () => {
    expect(typeof shadow['shadow-card'].light).toBe('string');
    expect(shadow['shadow-card'].light).toContain('rgba');
  });
});
