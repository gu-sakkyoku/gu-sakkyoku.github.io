"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { ChevronUp, MessageSquareQuote, Pause, Play, Repeat, Repeat1, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import type { ChristmasTrack } from "../../data/christmas";
import { christmasLyrics } from "../../data/christmas-lyrics";
import { BARS, nextIndex, playableIndices, readSpectrum, timeLabel, type RepeatMode } from "../../lib/album-playback";
import { onFrame, prefersStill, wake, winter } from "../../lib/winter";
import Lyrics from "./Lyrics";
import NowPlaying from "./NowPlaying";
import PageLights, { type PageTree } from "./PageLights";

const repeatModes = {
  off: { next: "all", label: "リピートなし。全曲リピートに変更" },
  all: { next: "one", label: "全曲リピート中。1曲リピートに変更" },
  one: { next: "off", label: "1曲リピート中。リピートを解除" },
} as const;

type Status = "paused" | "loading" | "playing" | "error";
const fullTitle = (track: ChristmasTrack) => [track.title, track.note].filter(Boolean).join(" ");

/** 曲名。feat. や Remix の表記は、同じ行で少し控えめにします。 */
function SongTitle({ track }: { track: ChristmasTrack }) {
  return <><span>{track.title}</span>{track.note && <> <small>{track.note}</small></>}</>;
}

// 再生時計が進むたびに、曲目全体を描き直さないようにします。
const TrackRow = memo(function TrackRow({ track, index, selected, active, onSelect }: {
  track: ChristmasTrack;
  index: number;
  selected: boolean;
  active: boolean;
  onSelect: (index: number) => void;
}) {
  const info = (
    <>
      <span className="xm-row-no">{index + 1}</span>
      <span className="xm-row-name"><SongTitle track={track} /></span>
      <span className="xm-row-artist">{track.artist}</span>
    </>
  );
  // 音源のない曲は、曲名だけを載せます。
  if (!track.audio) return <li><div className="xm-row">{info}</div></li>;
  return (
    <li>
      <button type="button" className="xm-row" aria-current={selected ? "true" : undefined}
        aria-label={`${index + 1}曲目 ${fullTitle(track)}　${track.artist}を${active ? "一時停止" : "再生"}${christmasLyrics[track.id] ? "（歌詞あり）" : ""}`}
        onClick={() => onSelect(index)}>
        {info}
        <span className="xm-row-time">{christmasLyrics[track.id] && <span className="xm-row-lyrics">歌詞</span>}{timeLabel(track.audio.seconds)}</span>
      </button>
    </li>
  );
});

/**
 * アルバムのページと、その再生です。
 * - 最初に再生すると、奥でぼけていたツリーにピントが合い、全画面の再生画面（NowPlaying）になります。
 *   閉じたあとは、曲目を見ながら画面下のバーで操作できます。
 * - ツリーの灯りは、1周が1曲。聴いた所までともるので、アルバム全体の再生バーを兼ねています。
 * - audioはアルバム全体で1つだけ。自動再生は、ユーザーが最初に再生した後の曲送りだけです。
 */
export default function ChristmasPlayer({ title, titleEn, artist, tracks, cover, jacket, download, children }: {
  title: string;
  titleEn: string;
  artist: string;
  tracks: ChristmasTrack[];
  /** ロック画面に出す、小さなジャケットの場所。 */
  cover: string;
  jacket: ReactNode;
  /** 再生ボタンのとなりに置く、無料ダウンロード。 */
  download: ReactNode;
  children?: ReactNode;
}) {
  const order = useMemo(() => playableIndices(tracks), [tracks]);
  const [index, setIndex] = useState(order[0] ?? 0);
  const [status, setStatus] = useState<Status>("paused");
  const [opened, setOpened] = useState(false);
  const [isNow, setNow] = useState(false);
  /** 歌詞を出すかどうか。歌詞のない曲へ移っても覚えていて、次に歌詞のある曲でまた開きます。 */
  const [wantsLyrics, setWantsLyrics] = useState(false);
  const [mode, setMode] = useState<RepeatMode>("off");
  const [muted, setMuted] = useState(false);
  const [position, setPosition] = useState(0);
  const [measured, setMeasured] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const spectrum = useRef<{ src: string; data?: Uint8Array }>(null);
  /** 再生バーをつまんでいる間の、離したら移る位置（秒）。 */
  const scrub = useRef<number>(null);
  const tree = useRef<PageTree>(null);
  const isAway = useRef(false);
  const track = tracks[index];
  const lyrics = christmasLyrics[track.id];
  const isReading = wantsLyrics && Boolean(lyrics);
  // 歌詞のない曲へ移ったときは、消え終わるまで前の歌詞を残します。
  const [sheet, setSheet] = useState("");
  if (lyrics && sheet !== track.id) setSheet(track.id);
  const words = christmasLyrics[sheet];
  const active = status === "playing" || status === "loading";
  const duration = measured || track.audio?.seconds || 0;
  const live = useRef({ opened, index, duration });
  useEffect(() => { live.current = { opened, index, duration }; wake(); }, [opened, index, duration]);

  // 自分で曲を選び直したときだけ、前に聴いていた位置から再開します。
  // 連続再生では毎回冒頭から流し、ページを閉じたら再生位置も残しません。
  const bookmarks = useRef(new Map<number, number>());
  const start = useCallback((player: HTMLAudioElement) => {
    const src = player.getAttribute("src");
    setStatus("loading");
    player.play().catch((error: DOMException) => {
      // 早い曲送りや一時停止で中断された前の再生要求は、失敗として表示しません。
      if (error.name !== "AbortError" && player.getAttribute("src") === src) setStatus("error");
    });
  }, []);
  const play = useCallback((target: number, resume = true) => {
    const player = audio.current;
    const source = tracks[target].audio;
    if (!player || !source) return;

    // iOSでもタップの直後にplay()を呼べるよう、Reactの再描画を待たずに音源を指定します。
    if (target !== index || player.error || !player.hasAttribute("src")) {
      if (player.hasAttribute("src") && !player.error) {
        bookmarks.current.set(index, player.ended ? 0 : player.currentTime);
      }
      setIndex(target);
      setPosition(0);
      setMeasured(0);
      player.src = source.src;
      const savedTime = bookmarks.current.get(target);
      if (resume && savedTime) player.currentTime = savedTime;
    } else if (player.ended) {
      player.currentTime = 0;
    }
    if (!opened) setNow(true);
    setOpened(true);
    start(player);

    // 灯りの動きは音とは別の小さなファイルです。届かなくても再生は続きます。
    if (spectrum.current?.src !== source.spectrum) {
      const loading: { src: string; data?: Uint8Array } = { src: source.spectrum };
      spectrum.current = loading;
      fetch(source.spectrum)
        .then((response) => response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status))))
        .then((buffer) => { loading.data = new Uint8Array(buffer); })
        .catch(() => {});
    }
  }, [index, opened, tracks, start]);

  const select = useCallback((target: number) => {
    if (index === target && active) {
      audio.current?.pause();
      setStatus("paused");
    } else {
      play(target);
    }
  }, [index, active, play]);

  const seek = useCallback((seconds: number) => {
    if (!audio.current || !duration) return;
    const time = Math.min(duration, Math.max(0, seconds));
    audio.current.currentTime = time;
    setPosition(time);
    wake();
  }, [duration]);

  const hear = useCallback(() => {
    const player = audio.current;
    const isPlaying = Boolean(player && !player.paused && !player.ended && player.readyState > 2) && scrub.current === null;
    return { time: scrub.current ?? player?.currentTime ?? 0, isPlaying };
  }, []);

  /** 押した歌詞の行から聴きます。止めていたら、再生も始めます。 */
  const sing = useCallback((seconds: number) => {
    seek(seconds);
    if (audio.current?.paused) play(index);
  }, [seek, play, index]);

  const grab = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const seconds = Math.min(1, Math.max(0, (event.clientX - left) / width)) * duration;
    scrub.current = seconds;
    setPosition(seconds);
    wake();
  };

  const advance = useCallback((action: "prev" | "next" | "ended") => {
    // 曲の途中で「前の曲」を押したら、まず曲の頭へ戻ります。
    if (action === "prev" && (audio.current?.currentTime ?? 0) > 3) { seek(0); return; }
    const target = nextIndex(order, index, mode, action);
    if (target !== undefined) play(target, false);
    else setStatus("paused");
  }, [order, index, mode, play, seek]);

  // 音の再生位置から、灯りの状態を毎コマ決めます。絵を描くのは PageLights と NowPlaying です。
  useEffect(() => {
    const levels = new Float32Array(BARS);
    const stop = onFrame((elapsed) => {
      const player = audio.current;
      if (!player || !live.current.opened) return false;
      const playing = !player.paused && !player.ended && player.readyState > 2 && !prefersStill();
      if (playing && spectrum.current?.data) readSpectrum(spectrum.current.data, player.currentTime, levels);
      else levels.fill(0);
      for (let bar = 0; bar < BARS; bar++) {
        const gap = levels[bar] - winter.bands[bar];
        winter.bands[bar] += gap * Math.min(1, elapsed * (gap > 0 ? 34 : 9));
      }
      winter.speed += (Number(playing) - winter.speed) * Math.min(1, elapsed * (playing ? 4 : 2.2));
      if (!playing && winter.speed < 0.01) winter.speed = 0;

      // 曲を移ると、灯りが溝の上を走って新しい場所へ着きます。
      const { index, duration } = live.current;
      const through = duration ? Math.min(1, (scrub.current ?? player.currentTime) / duration) : 0;
      const gap = (index + through) / tracks.length - winter.heard;
      const isThere = prefersStill() || Math.abs(gap) < 0.0002;
      winter.heard += isThere ? gap : gap * (1 - Math.exp(-elapsed * (Math.abs(gap) > 0.4 ? 2.4 : 5)));
      return playing || winter.speed > 0 || !isThere;
    });
    return () => { stop(); winter.speed = 0; winter.heard = 1; winter.bands.fill(0); };
  }, [tracks]);

  // ロック画面・イヤホン・キーボードの再生ボタンからも操作できるようにします。
  useEffect(() => {
    if (!opened || !("mediaSession" in navigator)) return;
    const media = navigator.mediaSession;
    media.metadata = new MediaMetadata({
      title: fullTitle(track), artist: track.artist, album: title,
      artwork: [{ src: cover, sizes: "480x480", type: "image/webp" }],
    });
    const actions: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ["play", () => play(index)],
      ["pause", () => audio.current?.pause()],
      ["previoustrack", () => advance("prev")],
      ["nexttrack", order.length > 1 ? () => advance("next") : null],
      ["seekto", (details) => seek(details.seekTime ?? 0)],
    ];
    for (const [action, handler] of actions) media.setActionHandler(action, handler);
    return () => { for (const [action] of actions) media.setActionHandler(action, null); };
  }, [opened, track, title, cover, index, order, play, advance, seek]);

  const close = useCallback(() => setNow(false), []);
  const playLabel = status === "error" ? "再試行" : active ? "一時停止" : "再生";
  const minutes = Math.round(tracks.reduce((sum, item) => sum + (item.audio?.seconds ?? 0), 0) / 60);
  const failure = status === "error" && (
    <p className="xm-failure" role="alert">再生できませんでした。もう一度押すか、別の曲を選んでください。</p>
  );
  const song = (
    <div className="xm-song" aria-live="polite" aria-atomic="true">
      <p className="xm-song-title"><SongTitle track={track} /></p>
      <p className="xm-song-artist">{track.artist}</p>
    </div>
  );
  const keys = (
    <HStack className="xm-keys" vAlign="center">
      <IconButton variant="ghost" className="xm-prev" label="前の曲" icon={<SkipBack fill="currentColor" />} onClick={() => advance("prev")} />
      <IconButton variant="ghost" className="xm-play" label={playLabel} aria-busy={status === "loading"}
        icon={status === "error" ? <RotateCcw /> : active ? <Pause fill="currentColor" strokeWidth={0} /> : <Play fill="currentColor" />}
        onClick={() => select(index)} />
      <IconButton variant="ghost" className="xm-next" label="次の曲" icon={<SkipForward fill="currentColor" />}
        isDisabled={order.length < 2} onClick={() => advance("next")} />
    </HStack>
  );
  const progress = { "--at": `${duration ? Math.min(100, (position / duration) * 100) : 0}%` } as CSSProperties;

  return (
    <>
      <article className="xm-front" data-state={status}>
        <PageLights tree={tree} isAway={isAway} />
        <div className="xm-hero">
          <figure className="xm-sleeve">{jacket}</figure>
          <div className="xm-words">
            <div className="xm-names">
              <Heading level={1}>{title}</Heading>
              <p className="xm-by">{artist}</p>
              <p className="xm-en" lang="en">{titleEn}</p>
            </div>
            <div className="xm-acts">
              {order.length > 0 && (
                <Button label={playLabel} variant="primary" size="lg"
                  icon={active ? <Pause size={17} fill="currentColor" strokeWidth={0} /> : <Play size={17} fill="currentColor" />}
                  onClick={() => select(index)} />
              )}
              {download}
            </div>
          </div>
        </div>

        <Heading level={2} className="sr-only">収録曲</Heading>
        <ol className="xm-tracks">
          {tracks.map((item, i) => (
            <TrackRow key={item.id} track={item} index={i} selected={opened && i === index}
              active={active && i === index} onSelect={select} />
          ))}
        </ol>
        <p className="xm-total">{tracks.length}曲{tracks.every((item) => item.audio) && `・${minutes}分`}</p>
        {children}
      </article>

      <audio ref={audio} preload="none" muted={muted}
        onPlaying={(event) => {
          const player = event.currentTarget;
          if (player.paused) return;
          player.muted = muted;
          setStatus("playing");
          wake();
        }}
        onWaiting={(event) => { if (!event.currentTarget.paused) setStatus("loading"); }}
        onPause={(event) => {
          const player = event.currentTarget;
          if (player.paused && !player.error && !player.ended) setStatus("paused");
        }}
        onError={(event) => { if (event.currentTarget.error) setStatus("error"); }}
        onTimeUpdate={(event) => {
          if (scrub.current === null) setPosition(event.currentTarget.currentTime);
          wake();
        }}
        onDurationChange={(event) => {
          const seconds = event.currentTarget.duration;
          setMeasured(Number.isFinite(seconds) ? seconds : 0);
        }}
        onEnded={(event) => {
          const player = event.currentTarget;
          if (!player.ended) return;
          const time = player.currentTime;
          // iPhoneは、消音のまま鳴らし始めると音の出力を作らず、すぐに「終わった」ことにします。
          // 音を戻して同じ所から始め直し、鳴り出した瞬間に消します（onPlaying）。
          if (player.muted && time < (track.audio?.seconds ?? 0) - 1) {
            player.muted = false;
            player.load();
            player.currentTime = time;
            start(player);
          } else {
            advance("ended");
          }
        }}
      />

      {/* 曲目を見ている間の、小さな操作バー。最初に再生するまでは出しません。 */}
      <section className="xm-dock" aria-label="再生の操作" inert={!opened} data-away={isNow || !opened ? "" : undefined} style={progress}>
        <button type="button" className="xm-expand" aria-label="再生画面を開く" onClick={() => setNow(true)} />
        {/* eslint-disable-next-line @next/next/no-img-element -- 静的書き出しのため、用意した軽い画像をそのまま使います。 */}
        <img src={cover} alt="" width={480} height={480} loading="lazy" className="xm-thumb" />
        {song}
        {keys}
        <span className="xm-dock-time" aria-hidden="true">{timeLabel(position)}<ChevronUp size={18} /></span>
        <span className="xm-line" aria-hidden="true" />
        {!isNow && failure}
      </section>

      <NowPlaying isOpen={isNow} onClose={close} tree={tree} isAway={isAway} isPlaying={status === "playing"} isReading={isReading}
        reader={lyrics && (
          <ToggleButton className="xm-reader" label="歌詞" isPressed={isReading} onPressedChange={setWantsLyrics}
            icon={<MessageSquareQuote size={20} />} />
        )}
        lyrics={words && <Lyrics key={sheet} source={words} isShown={isNow && isReading} isPlaying={status === "playing"} hear={hear} onSing={sing} />}
        head={<>
          {/* eslint-disable-next-line @next/next/no-img-element -- 静的書き出しのため、用意した軽い画像をそのまま使います。 */}
          <img src={cover} alt="" width={480} height={480} loading="lazy" className="xm-thumb" />
          {song}
        </>}>
        {song}
        {isNow && failure}
        {/* 指やマウスは線のどこに触れても動き、離したときに1度だけ音を移します。つまんでいる間は灯りだけが付いてきます。 */}
        <div className="xm-seek" style={progress}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            grab(event);
          }}
          onPointerMove={(event) => { if (scrub.current !== null) grab(event); }}
          onLostPointerCapture={() => {
            if (scrub.current !== null) seek(scrub.current);
            scrub.current = null;
          }}>
          {/* キーボードと読み上げは、標準の再生位置のつまみが受け持ちます。 */}
          <input type="range" aria-label="再生位置" aria-valuetext={`${timeLabel(position)}、全体${timeLabel(duration)}`}
            min={0} max={duration || 1} step={0.1} value={position}
            onChange={(event) => seek(event.currentTarget.valueAsNumber)}
            onKeyDown={(event) => {
              // タッチは細かく、左右キーはフレーズを聴き直しやすい5秒単位にします。
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              seek(position + (event.key === "ArrowLeft" ? -5 : 5));
            }}
          />
        </div>
        <HStack className="xm-times" hAlign="between">
          <span>{timeLabel(position)}</span>
          <span><span className="sr-only">{tracks.length}曲中{index + 1}曲目</span><span aria-hidden="true">{index + 1} / {tracks.length}</span></span>
          <span>{timeLabel(duration)}</span>
        </HStack>
        <HStack className="xm-controls" hAlign="between" vAlign="center">
          <IconButton variant="ghost" label={repeatModes[mode].label} className={mode === "off" ? undefined : "xm-on"}
            icon={mode === "one" ? <Repeat1 size={21} /> : <Repeat size={21} />}
            onClick={() => setMode(repeatModes[mode].next)} />
          {keys}
          <IconButton variant="ghost" label={muted ? "ミュートを解除" : "ミュート"} className={muted ? "xm-on" : undefined}
            icon={muted ? <VolumeX size={21} /> : <Volume2 size={21} />} onClick={() => setMuted(!muted)} />
        </HStack>
      </NowPlaying>
    </>
  );
}
