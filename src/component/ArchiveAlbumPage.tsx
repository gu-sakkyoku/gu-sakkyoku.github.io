import type { ArchiveAlbum } from "../data/archiveAlbums";
import AlbumPage from "./album/AlbumPage";
import Artwork from "./ui/Artwork";

/**
 * 2024・2025年の作品データを、全作品共通の作品ページ（AlbumPage）へ渡します。
 * Horoscopeには、もう1枚の絵もあります。曲リストの最後に、切り替えの操作なしでそのまま見せます。
 */
export default function ArchiveAlbumPage({ album }: { album: ArchiveAlbum }) {
  return (
    <AlbumPage
      year={album.year}
      title={album.title}
      artwork={album.artwork}
      edition={`${album.ordinal === 1 ? "1st" : "2nd"}アルバム`}
      videoId={album.crossfadeVideoId}
      anchors={{ tracks: "archive-tracks", disc: "archive-disc", crossfade: "archive-crossfade" }}
      discs={album.discs.map((disc) => ({
        name: disc.name,
        tracks: disc.tracks.map((track) => ({
          title: track.title,
          credits: track.credits,
          lyricHref: track.lyricPath,
          artwork: track.artwork ? { src: track.artwork, alt: `${track.title}のイメージ` } : undefined,
        })),
      }))}
      insert={
        album.year === 2025 && (
          <Artwork src="/cover2.png" alt="Horoscopeのもう一つのジャケット画像" sizes="(max-width: 47.99rem) 92vw, 560px" className="track-insert" />
        )
      }
    />
  );
}
