import { Heading } from "@astryxdesign/core/Heading";
import ClientWrapper from "../component/ClientWrapper";
import TextLink from "../component/ui/TextLink";
import { homeNavigation } from "../data/navigation";

// 終了した企画へのブックマークなど、古いURLからも作品を探し直せるようにします。
export default function NotFound() {
  return (
    <ClientWrapper world="christmas" className="missing-page">
      <div className="site-container">
        <Heading level={1}>ページが見つかりません</Heading>
        <p>URLが変わったか、公開が終了した可能性があります。</p>
        <TextLink href={homeNavigation.href}>トップページへ</TextLink>
      </div>
    </ClientWrapper>
  );
}
