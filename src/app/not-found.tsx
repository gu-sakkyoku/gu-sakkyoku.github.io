import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import ClientWrapper from "../component/ClientWrapper";
import { homeNavigation } from "../data/navigation";

// 終了した企画へのブックマークなど、古いURLからも作品を探し直せるようにします。
export default function NotFound() {
  return (
    <ClientWrapper world="christmas" className="missing-page">
      <VStack gap={5} hAlign="center" className="site-container">
        <Text aria-hidden="true" className="missing-number">404</Text>
        <Heading level={1}>ページが見つかりません</Heading>
        <Text as="p">URLが変わったか、公開が終了した可能性があります。</Text>
        <Button href={homeNavigation.href} label="トップページへ" variant="primary" />
      </VStack>
    </ClientWrapper>
  );
}
