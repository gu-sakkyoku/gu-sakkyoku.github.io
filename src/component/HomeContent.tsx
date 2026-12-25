import ClientWrapper from "./ClientWrapper";
import Mainpage from "./Mainpage";

/**
 * トップページの外枠です。クリスマスアルバムのテーマで表示します。
 * 読み込み演出は置かず、開いた瞬間から本文が見えるようにしています。
 */
export default function HomeContent() {
  return (
    <ClientWrapper world="christmas" className="home-main">
      <Mainpage />
    </ClientWrapper>
  );
}
