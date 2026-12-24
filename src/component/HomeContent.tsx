import AlbumMotion from "./AlbumMotion";
import ClientWrapper from "./ClientWrapper";
import Mainpage from "./Mainpage";

/**
 * トップページの外枠です。クリスマスアルバムのテーマで表示します。
 * 以前あった読み込み演出はやめ、開いた瞬間から本文が見えるようにしています。
 */
export default function HomeContent() {
  return (
    <ClientWrapper world="christmas" className="home-main">
      <AlbumMotion>
        <Mainpage />
      </AlbumMotion>
    </ClientWrapper>
  );
}
