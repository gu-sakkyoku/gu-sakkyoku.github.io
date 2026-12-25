import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

// 「Horoscope」の色。ジャケットの群青の夜空と、淡い月の色で組みます。星の軌跡は StarTrails.tsx が描きます。
// 書体は、見る人の端末に入っている標準の書体です（iPhoneならSan Franciscoとヒラギノ）。
// 変更後は npx astryx theme build src/themes/horoscope/horoscopeTheme.ts で再生成します。
const family = 'system-ui';
const fallbacks = '"Hiragino Sans", "Yu Gothic UI", "Noto Sans JP", sans-serif';

export const horoscopeTheme = defineTheme({
  name: 'horoscope',
  extends: neutralTheme,
  color: {accent: '#f4f3fd', neutralStyle: 'cool'},
  typography: {
    scale: {base: 16, ratio: 1.25},
    body: {family, fallbacks},
    heading: {family, fallbacks, weight: 'bold'},
    code: {family: 'ui-monospace', fallbacks: 'monospace'},
  },
  tokens: {
    '--color-accent': '#f4f3fd',
    '--color-accent-muted': '#24226a',
    '--color-on-accent': '#14113f',
    '--color-background-body': '#0f0d3a',
    '--color-background-surface': '#0f0d3a',
    '--color-background-card': '#19174f',
    '--color-background-popover': '#19174f',
    '--color-background-muted': '#211f60',
    '--color-text-primary': '#f4f3fd',
    '--color-text-secondary': '#b1aedb',
    '--color-text-accent': '#f4f3fd',
    '--color-icon-primary': '#f4f3fd',
    '--color-icon-secondary': '#b1aedb',
    '--color-icon-accent': '#f4f3fd',
    '--color-border': '#2b296b',
    '--color-border-emphasized': '#7f7bc0',
    '--focus-outline-color': '#f6f2a6', // ジャケットの月の色
    '--radius-element': '10px',
    '--radius-container': '16px',
    '--radius-page': '16px',
  },
  components: {
    button: {base: {borderRadius: '999px', minHeight: '44px', fontWeight: '600'}},
  },
});
