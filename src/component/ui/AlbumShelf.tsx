import { Heading } from "@astryxdesign/core/Heading";
import { albums } from "../../data/albums";
import { christmas } from "../../data/christmas";
import Artwork from "./Artwork";
import JacketHandoff from "./JacketHandoff";

/**
 * 作品ページの下に置く「ほかのアルバム」です。いま見ている作品を除いて、ジャケットを大きく並べます。
 * 年度データ（albums.ts）から作るので、新しい年度を追加すれば自動で並びます。
 */
export default function AlbumShelf({ exceptYear }: { exceptYear: number }) {
  const items = [
    { href: christmas.path, title: christmas.title, artwork: christmas.artwork, alt: christmas.artworkAlt, note: `全${christmas.tracks.length}曲` },
    ...[...albums]
      .sort((a, b) => b.year - a.year)
      .flatMap((album) =>
        album.detailPath && album.artwork && album.year !== exceptYear
          ? [{ href: album.detailPath, title: album.title, artwork: album.artwork, alt: `${album.title}のアルバムジャケット`, note: `${album.year}年` }]
          : [],
      ),
  ];
  return (
    <ul className="album-shelf">
      <JacketHandoff />
      {items.map((item) => (
        <li key={item.href}>
          <a className="album-shelf-card" href={item.href}>
            <Artwork src={item.artwork} alt={item.alt} sizes="(max-width: 47.99rem) 88px, 370px" className="album-shelf-art" jacketHref={item.href} />
            <span>
              <Heading level={3}>{item.title}</Heading>
              <span className="album-shelf-note">{item.note}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
