/**
 * ジャケットに十字に掛けた赤いリボンです。まだ聴けない間・まだ再生していない間は「開ける前の贈り物」に見せます。
 * 最初に再生すると、結び目がほどけて帯が端へ抜けます（動きは worlds/christmas.css の xm-opened）。
 * 帯はジャケットの面で切り抜き、結び目だけを面の外まで出します。写真の街灯には掛からない位置に置いています。
 */
export default function GiftRibbon() {
  return (
    <span className="xm-gift" aria-hidden="true">
      <span className="xm-bands">
        <i className="xm-band xm-band--down" />
        <i className="xm-band xm-band--across" />
      </span>
      <svg className="xm-bow" viewBox="0 0 220 190" fill="none">
        <defs>
          <linearGradient id="bow-satin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8d1224" />
            <stop offset=".3" stopColor="#d23a4c" />
            <stop offset=".52" stopColor="#b01a30" />
            <stop offset=".78" stopColor="#7c0d1e" />
            <stop offset="1" stopColor="#a81c30" />
          </linearGradient>
          <linearGradient id="bow-inside" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a0711" />
            <stop offset="1" stopColor="#7d1022" />
          </linearGradient>
          <linearGradient id="bow-tail" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6d0a1a" />
            <stop offset=".35" stopColor="#c02b3f" />
            <stop offset=".7" stopColor="#9a1429" />
            <stop offset="1" stopColor="#bf2d41" />
          </linearGradient>
          <radialGradient id="bow-knot" cx=".38" cy=".3" r=".8">
            <stop offset="0" stopColor="#e2596a" />
            <stop offset=".45" stopColor="#b31c32" />
            <stop offset="1" stopColor="#640917" />
          </radialGradient>
          <filter id="bow-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" /></filter>
        </defs>
        <g className="xm-tails">
          <path d="M106 84C96 112 74 138 48 164l22 1 5 19c26-27 44-58 46-94z" fill="url(#bow-tail)" />
          <path d="M112 84c8 30 26 56 52 78l-21 5-2 20c-27-23-43-56-46-96z" fill="url(#bow-tail)" />
          <path d="M108 96c-8 24-22 44-40 62M118 98c8 22 20 42 36 58" stroke="#f08a94" strokeOpacity=".5" strokeWidth="3" filter="url(#bow-soft)" />
        </g>
        <g className="xm-loop xm-loop--left">
          <path d="M110 82C98 52 62 16 30 22 4 27 2 66 20 86c18 19 62 16 90-4z" fill="url(#bow-satin)" />
          <path d="M104 80C84 66 54 44 32 48c-14 3-12 24 0 32 16 11 48 10 72 0z" fill="url(#bow-inside)" />
          <path d="M100 70C82 48 56 30 34 32M22 78c12 12 40 14 70 6" stroke="#f49aa3" strokeOpacity=".6" strokeWidth="4" strokeLinecap="round" filter="url(#bow-soft)" />
          <path d="M108 82C92 76 74 66 60 56M108 83c-16 2-34 3-50-1" stroke="#3d050e" strokeOpacity=".65" strokeWidth="1.6" />
        </g>
        <g className="xm-loop xm-loop--right">
          <path d="M112 82c10-34 44-68 76-64 28 4 32 42 14 64-18 20-62 20-90 0z" fill="url(#bow-satin)" />
          <path d="M118 80c18-18 48-40 70-36 15 3 14 25 2 34-16 11-48 12-72 2z" fill="url(#bow-inside)" />
          <path d="M122 68c16-22 40-40 62-38M200 76c-12 12-40 16-70 8" stroke="#f49aa3" strokeOpacity=".6" strokeWidth="4" strokeLinecap="round" filter="url(#bow-soft)" />
          <path d="M114 82c16-7 34-18 48-29M114 83c16 3 34 3 50-2" stroke="#3d050e" strokeOpacity=".65" strokeWidth="1.6" />
        </g>
        <g className="xm-knot">
          <path d="M94 70c8-7 26-7 34 0 5 8 5 20 0 28-8 7-26 7-34 0-5-8-5-20 0-28z" fill="url(#bow-knot)" />
          <path d="M101 70c-4 9-4 19 0 28M112 67c-1 11-1 22 0 34M122 71c3 9 3 18 0 27" stroke="#4a0711" strokeOpacity=".5" strokeWidth="1.4" />
        </g>
      </svg>
    </span>
  );
}
