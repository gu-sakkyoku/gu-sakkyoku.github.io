"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ChevronRight, Pause, Play, Repeat, Repeat1, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import type { ChristmasTrack } from "../../data/christmas";
import { BARS, nextIndex, playableIndices, readSpectrum, timeLabel, type RepeatMode } from "../../lib/album-playback";
import { fit, onFrame, prefersStill, wake, winter } from "../../lib/winter";
import GiftRibbon from "./GiftRibbon";

const repeatModes = {
  off: { next: "all", label: "リピートなし。全曲リピートに変更" },
  all: { next: "one", label: "全曲リピート中。1曲リピートに変更" },
  one: { next: "off", label: "1曲リピート中。リピートを解除" },
} as const;

type Status = "paused" | "loading" | "playing" | "error";
const numberOf = (index: number) => String(index + 1).padStart(2, "0");
const fullTitle = (track: ChristmasTrack) => [track.title, track.note].filter(Boolean).join(" ");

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
      {/* 動画と同じく、いまの曲だけ行頭に矢印が付きます。 */}
      <ChevronRight className="xm-row-mark" size={16} aria-hidden="true" />
      <Text className="xm-row-no">{numberOf(index)}.</Text>
      <Text className="xm-row-name">
        {track.title ? <>{fullTitle(track)} <span>/ {track.artist}</span></> : "曲名は準備中です"}
      </Text>
    </>
  );
  if (!track.audio) return <li className="xm-row">{info}</li>;
  return (
    <li>
      <button type="button" className="xm-row" aria-current={selected ? "true" : undefined}
        aria-label={`${index + 1}曲目 ${fullTitle(track)}　${track.artist}を${active ? "一時停止" : "再生"}`}
        onClick={() => onSelect(index)}>
        {info}
        <Text className="xm-time">{timeLabel(track.audio.seconds)}</Text>
      </button>
    </li>
  );
});

/**
 * クロスフェード動画の画面をそのまま操作できるようにした、アルバム1枚ぶんのプレイヤーです。
 * 最初に再生するまではジャケットに赤いリボンが掛かっていて、押すとほどけてレコードが滑り出ます。
 * audioはアルバム全体で1つだけ。自動再生は、ユーザーが最初に再生した後の曲送りだけです。
 */
export default function ChristmasPlayer({ title, titleEn, tracks, jacket, logo, children }: {
  title: string;
  titleEn: string;
  tracks: ChristmasTrack[];
  jacket: ReactNode;
  logo: string;
  children?: ReactNode;
}) {
  const order = useMemo(() => playableIndices(tracks), [tracks]);
  const [index, setIndex] = useState(order[0] ?? 0);
  const [status, setStatus] = useState<Status>("paused");
  const [opened, setOpened] = useState(false);
  const [mode, setMode] = useState<RepeatMode>("off");
  const [muted, setMuted] = useState(false);
  const [position, setPosition] = useState(0);
  const [measured, setMeasured] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const meter = useRef<HTMLCanvasElement>(null);
  const spectrum = useRef<{ src: string; data?: Uint8Array }>(null);
  const track = tracks[index];
  const canListen = order.length > 0;
  const active = status === "playing" || status === "loading";
  const duration = measured || track.audio?.seconds || 0;

  // 自分で曲を選び直したときだけ、前に聴いていた位置から再開します。
  // 連続再生では毎回冒頭から流し、ページを閉じたら再生位置も残しません。
  const bookmarks = useRef(new Map<number, number>());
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
    setOpened(true);
    setStatus("loading");
    player.play().catch((error: DOMException) => {
      // 早い曲送りや一時停止で中断された前の再生要求は、失敗として表示しません。
      if (error.name !== "AbortError" && player.getAttribute("src") === source.src) setStatus("error");
    });

    // 白い棒と電球の動きは音とは別の小さなファイルです。届かなくても再生は続きます。
    if (spectrum.current?.src !== source.spectrum) {
      const loading: { src: string; data?: Uint8Array } = { src: source.spectrum };
      spectrum.current = loading;
      fetch(source.spectrum)
        .then((response) => response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status))))
        .then((buffer) => { loading.data = new Uint8Array(buffer); })
        .catch(() => {});
    }
  }, [index, tracks]);

  const select = useCallback((target: number) => {
    if (index === target && active) {
      audio.current?.pause();
      setStatus("paused");
    } else {
      play(target);
    }
  }, [index, active, play]);

  const advance = useCallback((action: "prev" | "next" | "ended") => {
    const target = nextIndex(order, index, mode, action);
    if (target !== undefined) play(target, action !== "ended");
    else setStatus("paused");
  }, [order, index, mode, play]);

  const seek = useCallback((seconds: number) => {
    if (!audio.current || !duration) return;
    const time = Math.min(duration, Math.max(0, seconds));
    audio.current.currentTime = time;
    setPosition(time);
    wake();
  }, [duration]);

  // 白い棒とレコードの角度を、音の再生位置から毎コマ描きます。
  useEffect(() => {
    const canvas = meter.current!;
    let scene = fit(canvas);
    const levels = new Float32Array(BARS);
    const draw = () => {
      const { context, width, height } = scene;
      const step = width / BARS;
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#e9e6e2";
      for (let bar = 0; bar < BARS; bar++) {
        const tall = Math.max(3, winter.bars[bar] * height);
        context.fillRect(bar * step + step * 0.12, height - tall, step * 0.76, tall);
      }
    };
    const frame = (elapsed: number) => {
      const player = audio.current;
      winter.playing = Boolean(player && !player.paused && !player.ended && player.readyState > 2);
      if (winter.playing && spectrum.current?.data) readSpectrum(spectrum.current.data, player!.currentTime, levels);
      else levels.fill(0);
      let moving = false;
      for (let bar = 0; bar < BARS; bar++) {
        const gap = levels[bar] - winter.bars[bar];
        winter.bars[bar] += gap * Math.min(1, elapsed * (gap > 0 ? 34 : 9));
        if (winter.bars[bar] > 0.003) moving = true;
        else if (!winter.playing) winter.bars[bar] = 0;
      }
      if (label.current && player) label.current.style.rotate = `${(player.currentTime * 24) % 360}deg`;
      draw();
      return winter.playing || moving;
    };
    draw();
    const resize = new ResizeObserver(() => { scene = fit(canvas); draw(); });
    resize.observe(canvas);
    const stop = prefersStill() ? undefined : onFrame(frame);
    return () => { stop?.(); resize.disconnect(); winter.playing = false; winter.bars.fill(0); };
  }, []);

  // ロック画面・イヤホン・キーボードの再生ボタンからも操作できるようにします。
  useEffect(() => {
    if (!opened || !("mediaSession" in navigator)) return;
    const media = navigator.mediaSession;
    const cover = document.querySelector<HTMLImageElement>(".xm-jacket img")?.currentSrc;
    media.metadata = new MediaMetadata({
      title: fullTitle(track), artist: track.artist, album: title,
      artwork: cover ? [{ src: cover, type: "image/webp" }] : [],
    });
    const actions: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ["play", () => play(index)],
      ["pause", () => audio.current?.pause()],
      ["previoustrack", order.length > 1 ? () => advance("prev") : null],
      ["nexttrack", order.length > 1 ? () => advance("next") : null],
      ["seekto", (details) => seek(details.seekTime ?? 0)],
    ];
    for (const [action, handler] of actions) media.setActionHandler(action, handler);
    return () => { for (const [action] of actions) media.setActionHandler(action, null); };
  }, [opened, track, title, index, order, play, advance, seek]);

  const playLabel = status === "error" ? "再試行" : active ? "一時停止" : "再生";

  return (
    <article className={`xm-stage${opened ? " xm-opened" : ""}`} data-state={status}>
      <figure className="xm-sleeve">
        <span className="xm-record" aria-hidden="true">
          <span className="xm-label" ref={label}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 静的書き出しのため、用意した軽い画像をそのまま使います。 */}
            <img src={logo} alt="" width={1200} height={636} loading="lazy" />
            <b>CHRISTMAS</b>
            <small>2026</small>
          </span>
        </span>
        <span className="xm-jacket">{jacket}</span>
        <GiftRibbon />
        {canListen && (
          // ジャケット自体も押せます。キーボードと読み上げには、同じ働きのボタンが別にあるので二重に出しません。
          <button type="button" className="xm-open" aria-hidden="true" tabIndex={-1} onClick={() => select(index)} />
        )}
      </figure>

      <VStack className="xm-desk" gap={0}>
        <HStack className="xm-status" hAlign="between" vAlign="center" gap={4}>
          <HStack vAlign="center" gap={3}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 静的書き出しのため、用意した軽い画像をそのまま使います。 */}
            <img src={logo} alt="群馬大学作曲部" width={1200} height={636} className="xm-logo" />
            {opened && <Heading level={1} className="xm-album">{title}</Heading>}
          </HStack>
          <Text className="xm-count">{opened ? `${numberOf(index)} / ${tracks.length}` : `全${tracks.length}曲`}</Text>
        </HStack>

        {opened ? (
          <VStack className="xm-now" gap={0} aria-live="polite" aria-atomic="true">
            <p className="xm-title">{numberOf(index)}. {track.title}{track.note && <small> {track.note}</small>}</p>
            <p className="xm-artist">{track.artist}</p>
          </VStack>
        ) : (
          <VStack className="xm-now" gap={0}>
            <Heading level={1} className="xm-title">{title}</Heading>
            <p className="xm-artist" lang="en">{titleEn}</p>
          </VStack>
        )}
        {/* 開ける前のボタンと、開けた後の白い棒は同じ場所で入れ替わるので、下の曲目は動きません。 */}
        <VStack className="xm-pulse" gap={0} hAlign="start" vAlign="center">
          <canvas ref={meter} className="xm-meter" aria-hidden="true" />
          {!opened && (canListen ? (
            <Button className="xm-start" label="リボンをほどいて聴く" variant="primary" size="lg"
              icon={<Play size={18} fill="currentColor" />} onClick={() => play(index)} />
          ) : (
            <p className="xm-wait">音源は準備中です。公開したら、このページで全曲を聴けます。</p>
          ))}
        </VStack>

        <Heading level={2} className="sr-only">収録曲</Heading>
        <ol className="xm-tracks">
          {tracks.map((item, i) => (
            <TrackRow key={i} track={item} index={i} selected={opened && i === index}
              active={active && i === index} onSelect={select} />
          ))}
        </ol>
      </VStack>
      {children}

      {canListen && (
        <section className="xm-dock" aria-label="再生の操作" inert={!opened}>
          <audio ref={audio} preload="none" muted={muted}
            onPlaying={(event) => { if (!event.currentTarget.paused) { setStatus("playing"); wake(); } }}
            onWaiting={(event) => { if (!event.currentTarget.paused) setStatus("loading"); }}
            onPause={(event) => {
              const player = event.currentTarget;
              if (player.paused && !player.error && !player.ended) setStatus("paused");
            }}
            onError={(event) => { if (event.currentTarget.error) setStatus("error"); }}
            onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
            onDurationChange={(event) => {
              const seconds = event.currentTarget.duration;
              setMeasured(Number.isFinite(seconds) ? seconds : 0);
            }}
            onEnded={(event) => { if (event.currentTarget.ended) advance("ended"); }}
          />
          {status === "error" && <p role="alert">再生できませんでした。再試行するか、別の曲を選んでください。</p>}
          <HStack className="xm-transport" vAlign="center" gap={1}>
            <IconButton variant="ghost" label="前の曲" icon={<SkipBack size={20} fill="currentColor" />}
              isDisabled={order.length < 2} onClick={() => advance("prev")} />
            <IconButton variant="primary" size="lg" className="xm-play" label={playLabel} aria-busy={status === "loading"}
              icon={status === "error" ? <RotateCcw size={22} /> : active ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
              onClick={() => select(index)} />
            <IconButton variant="ghost" label="次の曲" icon={<SkipForward size={20} fill="currentColor" />}
              isDisabled={order.length < 2} onClick={() => advance("next")} />
          </HStack>
          <HStack className="xm-timeline" vAlign="center" gap={4}>
            <Text className="xm-time">{timeLabel(position)}</Text>
            {/* 標準rangeのキーボード操作とタッチ範囲を保ち、見た目だけ動画の1本の線にします。 */}
            <HStack className="xm-seek">
              <progress aria-hidden="true" max={duration || 1} value={position} />
              <input type="range" aria-label="再生位置" aria-valuetext={`${timeLabel(position)}、全体${timeLabel(duration)}`}
                min={0} max={duration || 1} step={0.1} disabled={!opened} value={position}
                onChange={(event) => seek(event.currentTarget.valueAsNumber)}
                onKeyDown={(event) => {
                  // タッチは細かく、左右キーはフレーズを聴き直しやすい5秒単位にします。
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  event.preventDefault();
                  seek(position + (event.key === "ArrowLeft" ? -5 : 5));
                }}
              />
            </HStack>
            <Text className="xm-time">{timeLabel(duration)}</Text>
          </HStack>
          <HStack className="xm-options" vAlign="center" gap={1}>
            <IconButton variant="ghost" label={repeatModes[mode].label} className={mode === "off" ? undefined : "xm-on"}
              icon={mode === "one" ? <Repeat1 size={20} /> : <Repeat size={20} />}
              onClick={() => setMode(repeatModes[mode].next)} />
            <IconButton variant="ghost" label={muted ? "ミュートを解除" : "ミュート"}
              icon={muted ? <VolumeX size={20} /> : <Volume2 size={20} />} onClick={() => setMuted(!muted)} />
          </HStack>
        </section>
      )}
    </article>
  );
}
