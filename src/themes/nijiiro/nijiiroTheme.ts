import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

// 「虹色memory」の色。ジャケットの地の藤色を紙の色にし、文字は髪の濃い紫にします。虹の光は写真で、文字や枠には使いません。
// 書体は、見る人の端末に入っている標準の書体です（iPhoneならSan Franciscoとヒラギノ）。
// 変更後は npx astryx theme build src/themes/nijiiro/nijiiroTheme.ts で再生成します。
const family = 'system-ui';
const fallbacks = '"Hiragino Sans", "Yu Gothic UI", "Noto Sans JP", sans-serif';

export const nijiiroTheme = defineTheme({
  name: 'nijiiro',
  extends: neutralTheme,
  color: {accent: '#4b2f86', neutralStyle: 'cool'},
  typography: {
    scale: {base: 16, ratio: 1.25},
    body: {family, fallbacks},
    heading: {family, fallbacks, weight: 'bold'},
    code: {family: 'ui-monospace', fallbacks: 'monospace'},
  },
  tokens: {
    '--color-accent': '#4b2f86',
    '--color-accent-muted': '#cbc3ec',
    '--color-on-accent': '#ffffff',
    '--color-background-body': '#dfdbf5',
    '--color-background-surface': '#dfdbf5',
    '--color-background-card': '#ebe8fa',
    '--color-background-popover': '#f1effb',
    '--color-background-muted': '#d2ccee',
    '--color-text-primary': '#271b43',
    '--color-text-secondary': '#4f4270',
    '--color-text-accent': '#4b2f86',
    '--color-icon-primary': '#271b43',
    '--color-icon-secondary': '#4f4270',
    '--color-icon-accent': '#4b2f86',
    '--color-border': '#c5bee3',
    '--color-border-emphasized': '#81759f',
    '--focus-outline-color': '#4b2f86',
    '--radius-element': '10px',
    '--radius-container': '16px',
    '--radius-page': '16px',
  },
  components: {
    button: {base: {borderRadius: '999px', minHeight: '44px', fontWeight: '600'}},
  },
});
