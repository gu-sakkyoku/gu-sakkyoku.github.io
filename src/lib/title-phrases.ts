/**
 * 曲名を、途中で折り返したくないまとまりに分けます。つなぎ直すと元の文字に戻ります（空白は単独で返します）。
 * 切れ目は「！」「―」「、」の後ろと、「feat.」の前です。
 */
export function titlePhrases(title: string): string[] {
  const [, name, space, featuring] = title.match(/^(.*?)(\s*)(\(?feat\..*)?$/u) ?? [];
  return [...(name?.match(/[^！―、]+[！―、]*|[！―、]+/gu) ?? []), space, featuring].filter((part): part is string => Boolean(part));
}
