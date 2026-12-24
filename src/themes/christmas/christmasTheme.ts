import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

// トップとクリスマスアルバムの共通色。ジャケットの写真から取った、夜空・雪・街灯の3色だけで組みます。
// 書体は、見る人の端末に入っている標準の書体です（iPhoneならSan Franciscoとヒラギノ）。
// 変更後は npx astryx theme build src/themes/christmas/christmasTheme.ts で再生成します。
const family = 'system-ui';
const fallbacks = '"Hiragino Sans", "Yu Gothic UI", "Noto Sans JP", sans-serif';

export const christmasTheme = defineTheme({
  name: 'christmas',
  extends: neutralTheme,
  color: {accent: '#fbfaf7', neutralStyle: 'warm'},
  typography: {
    scale: {base: 16, ratio: 1.25},
    body: {family, fallbacks},
    heading: {family, fallbacks, weight: 'bold'},
    code: {family: 'ui-monospace', fallbacks: 'monospace'},
  },
  tokens: {
    '--color-accent': '#fbfaf7', // ジャケットの白いふち。主役のボタンにだけ使います
    '--color-accent-muted': '#22242b',
    '--color-on-accent': '#10131d',
    '--color-background-body': '#090b11',
    '--color-background-surface': '#090b11',
    '--color-background-card': '#13161f',
    '--color-background-popover': '#13161f',
    '--color-background-muted': '#1c1f29',
    '--color-text-primary': '#f7f4ee',
    '--color-text-secondary': '#a6a4a1', // 夜空の上で 7.9:1
    '--color-text-accent': '#f7f4ee',
    '--color-icon-primary': '#f7f4ee',
    '--color-icon-secondary': '#a6a4a1',
    '--color-icon-accent': '#f7f4ee',
    '--color-border': '#282a30',
    '--color-border-emphasized': '#6b6a69',
    '--focus-outline-color': '#ffcd86', // 街灯の色
    '--radius-element': '10px',
    '--radius-container': '16px',
    '--radius-page': '16px',
  },
  components: {
    button: {base: {borderRadius: '999px', minHeight: '44px', fontWeight: '600'}},
  },
});
