import type { CSSProperties } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { albums } from "../../data/albums";
import { worldOfYear } from "../../data/worlds";
import Artwork from "../ui/Artwork";
import JacketHandoff from "../ui/JacketHandoff";
import AlbumScene, { SceneJacket } from "./AlbumScene";

/**
 * トップの作品一覧です。1作品を1つの窓にして、その作品の世界（作品ページの先頭と同じ場面）をのぞかせます。
 * 窓の全体が作品ページへのリンクで、押すとジャケットが作品ページのジャケットへつながります。
 * 年度データ（albums.ts）から作るので、新しい年度を追加すれば、いちばん新しい作品が横いっぱいに並びます。
 */
export default function AlbumTiles() {
  const items = [...albums].sort((a, b) => b.year - a.year);
  return (
    <ul className="album-tiles">
      <JacketHandoff />
      {items.map((album, index) => {
        if (!album.detailPath || !album.artwork) return null;
        const world = worldOfYear(album.year);
        const count = album.discs.reduce((total, disc) => total + disc.tracks.length, 0);
        return (
          <li key={album.year} className={`site-world--${world}`} style={{ "--order": index } as CSSProperties}>
            <a className="album-tile" href={album.detailPath}>
              <AlbumScene world={world}>
                <div className="album-tile-inner">
                  <SceneJacket world={world}>
                    <Artwork
                      src={album.artwork}
                      alt={`${album.title}のアルバムジャケット`}
                      sizes="(max-width: 47.99rem) 60vw, 352px"
                      className="scene-jacket"
                      jacketHref={album.detailPath}
                    />
                  </SceneJacket>
                  <div className="album-tile-copy">
                    <Heading level={3}>{album.title}</Heading>
                    <p>{album.year}年<span>{album.discs.length > 1 && `${album.discs.length}枚組 `}全{count}曲</span></p>
                  </div>
                </div>
              </AlbumScene>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
