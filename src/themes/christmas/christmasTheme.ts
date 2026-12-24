import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

// トップとクリスマスアルバムの共通色。クロスフェード動画と同じく、写真の夜の黒・雪の白・街灯の白熱色だけで組みます。
// 変更後は npx astryx theme build src/themes/christmas/christmasTheme.ts で再生成します。
export const christmasTheme = defineTheme({
  name: 'christmas',
  extends: neutralTheme,
  color: {accent: '#f6f3ee', neutralStyle: 'warm'},
  typography: {
    scale: {base: 16, ratio: 1.25},
    body: {family: 'var(--font-album-rounded)', fallbacks: '"Hiragino Maru Gothic ProN", "Yu Gothic", system-ui, sans-serif'},
    heading: {family: 'var(--font-album-rounded)', fallbacks: '"Hiragino Maru Gothic ProN", "Yu Gothic", sans-serif', weight: 'bold'},
    code: {family: 'var(--font-album-rounded)', fallbacks: 'ui-monospace, monospace'},
  },
  tokens: {
    '--color-accent': '#f6f3ee',
    '--color-accent-muted': '#24242a',
    '--color-on-accent': '#0b0c11',
    '--color-background-body': '#07080c',
    '--color-background-surface': '#0c0d13',
    '--color-background-card': '#101219',
    '--color-background-popover': '#101219',
    '--color-background-muted': '#1b1d25',
    '--color-text-primary': '#f6f3ee',
    '--color-text-secondary': '#b9b4ae', // 夜の黒で 9.8:1
    '--color-text-accent': '#ffd9a3',
    '--color-icon-primary': '#f6f3ee',
    '--color-icon-secondary': '#b9b4ae',
    '--color-icon-accent': '#ffd9a3',
    '--color-border': '#2b2c33',
    '--color-border-emphasized': '#6d6963',
    '--focus-outline-color': '#ffd9a3', // 街灯の色
    '--radius-element': '4px',
    '--radius-container': '4px',
    '--radius-page': '6px',
  },
  components: {
    // 動画の「公式サイトにて音源公開中！」と同じ、角の小さい白い札です。
    button: {base: {borderRadius: '4px', minHeight: '44px', fontWeight: '700'}},
  },
});
