import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

// 「炭酸予報」の色。ジャケットの空の青と、泡と雲の白で組みます。写真の空は src/app/worlds/tansan.css が置きます。
// 色の組は [雲の上の白いページ, 空の中のページ] です。歌詞ページは空の中（mode="dark"）で読みます。
// 書体は、見る人の端末に入っている標準の書体です（iPhoneならSan Franciscoとヒラギノ）。
// 変更後は npx astryx theme build src/themes/tansan/tansanTheme.ts で再生成します。
const family = 'system-ui';
const fallbacks = '"Hiragino Sans", "Yu Gothic UI", "Noto Sans JP", sans-serif';

export const tansanTheme = defineTheme({
  name: 'tansan',
  extends: neutralTheme,
  color: {accent: '#0a62b5', neutralStyle: 'cool'},
  typography: {
    scale: {base: 16, ratio: 1.25},
    body: {family, fallbacks},
    heading: {family, fallbacks, weight: 'bold'},
    code: {family: 'ui-monospace', fallbacks: 'monospace'},
  },
  tokens: {
    '--color-accent': ['#0a62b5', '#ffffff'],
    '--color-accent-muted': ['#e4f0fb', '#2a72b8'],
    '--color-on-accent': ['#ffffff', '#0b437d'],
    '--color-background-body': ['#ffffff', '#0b4688'],
    '--color-background-surface': ['#ffffff', '#0b4688'],
    '--color-background-card': ['#f2f6fa', '#14559b'],
    '--color-background-popover': ['#ffffff', '#0e4c91'],
    '--color-background-muted': ['#e9f0f7', '#1a5da6'],
    '--color-text-primary': ['#0c1f35', '#ffffff'],
    '--color-text-secondary': ['#54667a', '#d6e8fa'],
    '--color-text-accent': ['#0a62b5', '#ffffff'],
    '--color-icon-primary': ['#0c1f35', '#ffffff'],
    '--color-icon-secondary': ['#54667a', '#d6e8fa'],
    '--color-icon-accent': ['#0a62b5', '#ffffff'],
    '--color-border': ['#dbe4ed', '#3a7cbf'],
    '--color-border-emphasized': ['#7b8da0', '#a9cdf0'],
    '--focus-outline-color': ['#0a62b5', '#ffffff'],
    '--radius-element': '10px',
    '--radius-container': '16px',
    '--radius-page': '16px',
  },
  components: {
    button: {base: {borderRadius: '999px', minHeight: '44px', fontWeight: '600'}},
  },
});
