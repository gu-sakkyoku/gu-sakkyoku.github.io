import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import TextLink from "./ui/TextLink";

/**
 * クロスフェードは公開YouTubeを使い、音源配信Worker/R2を経由しません。
 * 自動再生は行わず、16:9の領域（AspectRatio）を予約して読み込み時の位置ずれを防ぎます。
 * 埋め込みを利用できない環境でも、直下の通常リンクから視聴できます。
 */
export default function CrossfadeVideo({ videoId, albumTitle }: { videoId: string; albumTitle: string }) {
  return (
    <div className="crossfade-video">
      <AspectRatio ratio={16 / 9} fit="cover" className="crossfade-video-frame">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}`}
          title={`${albumTitle} クロスフェード`}
          width="560"
          height="315"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="aspect-video h-auto w-full border-0"
        />
      </AspectRatio>
      <TextLink href={`https://www.youtube.com/watch?v=${videoId}`}>YouTubeでクロスフェードを聴く</TextLink>
    </div>
  );
}
