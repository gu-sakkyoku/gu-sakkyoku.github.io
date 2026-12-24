import { christmasAudio } from "./christmas-audio.generated.ts";

/**
 * 「クリスマスアルバム 2026」の作品情報です。
 * 曲名・作者・曲順は、部のクロスフェード動画（2026-12-24受領）の表記をそのまま写しています。
 * 動画に映っていなかった8曲目と、6曲目の記号は、同じ日に届いた音源のファイル名に合わせています。
 * 音源はここに書きません。`uv run scripts/prepare-christmas-audio.py <音源のフォルダ>` が
 * public/audio/christmas/ に試聴用のMP3を作り、曲番号ごとの登録も自動で行います（手順はREADME）。
 */
type Entry = {
  /** 大きく表示する曲名。 */
  title: string;
  /** 曲名の後ろに小さく添える部分（feat. や Remix の表記）。 */
  note?: string;
  artist: string;
};

export type ChristmasTrack = Entry & {
  /** 音源が届いた曲だけに付きます。ない曲は曲名だけを表示し、連続再生では飛ばします。 */
  audio?: { src: string; spectrum: string; seconds: number };
};

const entries: Entry[] = [
  { title: "Rewind Eve", artist: "Howl" },
  { title: "Chocolat", artist: "hosi" },
  { title: "SnowFlake", note: "(ft. 雪歌エフ)", artist: "C7" },
  { title: "wintry", artist: "NaHome" },
  { title: "neon christmas", artist: "naruru" },
  { title: "˖ ࣪ ⊹Noëlude ⋆₊⁺", artist: "Miriha" },
  { title: "Christmas", artist: "みず" },
  { title: "working on christmas", artist: "na" },
  { title: "願い×giftbox", note: "feat.四国めたん", artist: "スカイリバー" },
  { title: "あわてんぼうのサンタクロース", note: "(Toy-Fi Flip)", artist: "Howl" },
  { title: "pop pop", artist: "naruru" },
  { title: "Jingle Bell", note: "(tenkyou's Holy Night 1224BPM Remix)", artist: "天鴞 a.k.a. 37SH" },
  { title: "曇りのち晴れ", note: "winter remix feat.AiSuu", artist: "C7 (Remixed by コロッケクリームガニ)" },
  { title: "白夜", note: "feat.知声", artist: "花曇" },
];

export const trackNumber = (index: number) => String(index + 1).padStart(2, "0");

export const christmas = {
  title: "クリスマスアルバム 2026",
  titleEn: "Gunma University Composition Team Christmas Album 2026",
  path: "/christmas/",
  artwork: "/christmas-2026.jpg",
  /** ロック画面と再生バーに出す、小さなジャケット。 */
  cover: "/art/christmas-2026-480.webp",
  artworkAlt: "夜の街灯の光と降る雪を見上げた写真。クリスマスアルバム 2026のジャケット",
  /** 無料ダウンロード。全曲のMP3とジャケットのZIPを、GitHubのReleasesに置いています（差し替え方はREADME）。 */
  download: {
    href: "https://github.com/gu-sakkyoku/gu-sakkyoku.github.io/releases/download/christmas-2026/gunma-sakkyoku-christmas-album-2026.zip",
    size: "83MB",
  },
  /** 動画の「参加メンバー」と同じ順です。 */
  members: ["C7", "hosi", "Howl", "Miriha", "na", "NaHome", "naruru", "コロッケクリームガニ", "スカイリバー", "天鴞 a.k.a. 37SH", "花曇", "みず"],
  tracks: entries.map((entry, index): ChristmasTrack => {
    const seconds = christmasAudio[index + 1];
    const file = `/audio/christmas/${trackNumber(index)}`;
    return seconds ? { ...entry, audio: { src: `${file}.mp3`, spectrum: `${file}.bin`, seconds } } : entry;
  }),
};
