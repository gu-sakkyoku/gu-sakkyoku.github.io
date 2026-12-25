import type { AlbumEvent } from "../data/album2026";
import Fact, { FactList } from "./album/Fact";
import TextLink from "./ui/TextLink";

/**
 * イベントの出展情報です。日付・会場・価格は作品データから受け取り、ここには直接書きません。
 * 閲覧時の時計で表示を切り替えず、日付を明示した記録として掲載します。
 */
export default function AlbumEventNotice({ event }: { event: AlbumEvent }) {
  return (
    // イベント名と「出展情報」をそれぞれまとまりにし、末尾1文字だけの改行を防ぎます。
    <Fact id="album-event" title={<><span className="inline-block">{event.name}</span>{" "}<span className="inline-block">出展情報</span></>}>
      <FactList
        items={[
          { label: "開催日", value: <time dateTime={event.date}>{event.dateLabel}</time> },
          { label: "会場", value: event.venue },
          { label: "スペース", value: event.space },
          { label: "頒布価格", value: event.price },
        ]}
      />
      <TextLink href={event.url}>M3公式サイト</TextLink>
    </Fact>
  );
}
