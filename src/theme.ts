import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

/** The practice's navy and cyan on Astryx's controls. Values point at tokens.css. */
export const praxisTheme = defineTheme({
  name: 'praxis-1030',
  extends: neutralTheme,
  typography: {
    body: { family: 'Sofia Sans', fallbacks: 'system-ui, sans-serif' },
    heading: { family: 'Sofia Sans Semi Condensed', fallbacks: 'system-ui, sans-serif' },
    scale: { base: 17, ratio: 1.2 },
  },
  tokens: {
    '--color-accent': '#29b8db',
    '--color-on-accent': '#0a1a45',
    '--color-text-primary': '#0f1d45',
    '--color-text-secondary': '#47557c',
    '--color-text-accent': '#1249a8',
    '--color-border-control': '#7482a8',
    '--color-background-surface': '#fbfdff',
    '--color-background-popover': '#fbfdff',
    '--color-background-muted': '#e6eff8',
    '--focus-outline-color': '#1657c4',
  },
  components: {
    button: { base: { borderRadius: '10px', fontWeight: '600', whiteSpace: 'nowrap' }, 'size:lg': { height: '52px', paddingInline: '24px', fontSize: '17px' } },
    'text-input': { base: { minHeight: '52px', borderRadius: '10px' } },
    selector: { base: { minHeight: '52px', borderRadius: '10px' } },
    'text-area': { base: { borderRadius: '10px' } },
    'segmented-control': { base: { borderRadius: '12px' } },
    'segmented-control-item': { base: { borderRadius: '9px' } },
  },
});
