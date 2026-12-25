import type { ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";

/** 作品ページの「情報」の1行です。左に項目、右に内容を並べ、行と行は細い線で分けます。 */
export default function Fact({ title, id, children }: { title: ReactNode; id: string; children: ReactNode }) {
  return (
    <section className="fact" aria-labelledby={id}>
      <Heading level={2} id={id}>{title}</Heading>
      <div className="fact-body">{children}</div>
    </section>
  );
}

/** 「項目と値」の組。値には文字のほか、日付などの要素も入れられます。 */
export function FactList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="fact-list">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
