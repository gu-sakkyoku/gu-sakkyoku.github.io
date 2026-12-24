import { Button } from "@astryxdesign/core/Button";
import { Download } from "lucide-react";
import { christmas } from "../../data/christmas";

/**
 * アルバムの無料ダウンロード。再生ボタンのとなりに置きます。
 * カードのコードは要りません。ブラウザの通常のダウンロードに任せるので、押しても再生は止まりません。
 */
export default function FreeDownload() {
  return (
    <>
      <Button className="xm-free" label="無料ダウンロード" href={christmas.download.href} variant="secondary" size="lg"
        aria-describedby="free-download" icon={<Download size={17} />} />
      <p className="xm-free-note" id="free-download">
        全{christmas.tracks.length}曲のMP3とジャケット（ZIP・{christmas.download.size}）
      </p>
    </>
  );
}
