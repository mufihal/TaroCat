"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import cardsJson from "../data/cards.json";
import spreadsJson from "../data/spreads.json";
import { shuffle } from "../lib/deck";
import { forgetHistory, saveDaily, todaysCard } from "../lib/daily";
import { answerOf, DISCLAIMER, interpret, keywords, ORIENTATION_LABEL, shareText } from "../lib/interpret";
import { Stage } from "../lib/stage";
import { reactTo, taroFor } from "../lib/taro";
import type { Card, Drawn, Expression, Spread } from "../lib/types";
import BackButton from "./BackButton";
import Credit from "./Credit";
import Help from "./Help";
import Library from "./Library";
import Menu from "./Menu";
import Opening, { type Phase } from "./Opening";
import Result from "./Result";
import Room, { FLYING } from "./Room";
import ShareButton from "./ShareButton";
import Speech from "./Speech";

const cards = cardsJson as Card[];
const spreads = spreadsJson as Spread[];
const [SINGLE] = spreads;
const PAGES = { "#pustaka": "library", "#cara-main": "help" } as const;
const ASK: Record<string, string> = {
  umum: "Misalnya: apa yang perlu kuperhatikan?",
  cinta: "Misalnya: bagaimana aku bisa lebih terbuka?",
  "ya-tidak": "Misalnya: apa aku perlu ikut acaranya?",
};
const IDLE_MS = 45_000;
const LEAVE_MS = 260;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

type View = "opening" | "home" | "intro" | "pick" | "flying" | "reading" | "result" | "library" | "help";
const isPage = (v: View) => v === "library" || v === "help";
const mood = (event: string) => taroFor(event).expression_state;

export default function TaroCat() {
  const [view, setView] = useState<View>("opening");
  const [phase, setPhase] = useState<Phase>("white");
  const [reopened, setReopened] = useState(false);
  const [reaction, setReaction] = useState<(ReturnType<typeof reactTo> & { key: number }) | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [spread, setSpread] = useState<Spread>(SINGLE);
  const [question, setQuestion] = useState("");
  const [deck, setDeck] = useState<Drawn[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [expression, setExpression] = useState<Expression>("happy");
  const [homeEvent, setHomeEvent] = useState("home");
  const [talking, setTalking] = useState(false);
  const [stowing, setStowing] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const panel = useRef<HTMLElement>(null);
  const busy = useRef(false);
  const first = useRef(true);
  const viewRef = useRef(view);
  useEffect(() => { viewRef.current = view; });

  const drawn = picked.map((i) => deck[i]);
  const current = drawn[drawn.length - 1];
  const step = drawn.length - 1;
  const complete = drawn.length === spread.card_count;
  const daily = spread.category === "harian";
  const answer = current && answerOf(current, spread);

  useEffect(() => {
    forgetHistory();
    const s = (stage.current = new Stage(root.current!));
    return () => s.destroy();
  }, []);

  /** Kocok ulang dan siapkan gambar kartu yang akan terbang. */
  const deal = useCallback(() => {
    const next = shuffle(cards).slice(0, FLYING);
    for (const d of next) new Image().src = d.card.image_asset;
    setDeck(next);
    setPicked([]);
  }, []);
  useEffect(deal, [deal]);

  useEffect(() => {
    stage.current?.setSpread(["intro", "pick", "flying", "reading", "result"].includes(view), view === "intro" || view === "pick");
    if (isPage(view) || view === "result") return;
    if (view !== "flying") stage.current?.setPanel(view === "opening" ? null : panel.current);
    stage.current?.setReading(view === "flying" || view === "reading");
  }, [view, homeEvent]);

  // Pindahkan fokus ke tindakan utama tiap kali panel berganti.
  useEffect(() => {
    if (view === "opening") return;
    if (first.current) { first.current = false; return; }
    document.querySelector<HTMLElement>("[data-focus]")?.focus({ preventScroll: true });
  }, [view]);

  /** Semua perpindahan layar lewat sini: layar lama keluar dulu dengan halus, baru yang baru masuk. */
  const change = useCallback(async (apply: () => void) => {
    if (busy.current) return;
    busy.current = true;
    if (!stage.current?.still) { setLeaving(true); await wait(LEAVE_MS); }
    flushSync(() => { setLeaving(false); apply(); });
    busy.current = false;
  }, []);

  useEffect(() => {
    let retry: ReturnType<typeof setTimeout>;
    const target = () => PAGES[location.hash as keyof typeof PAGES];
    const sync = () => {
      clearTimeout(retry);
      if (busy.current) { retry = setTimeout(sync, 120); return; }
      const page = target();
      if (page) change(() => setView(page));
      else if (isPage(viewRef.current)) change(() => setView("home"));
    };
    // Tautan langsung ke sebuah halaman melewati scene pembuka.
    const page = target();
    if (page) setView(page);
    addEventListener("hashchange", sync);
    return () => { clearTimeout(retry); removeEventListener("hashchange", sync); };
  }, [change]);

  // Halaman pembuka: Taro mengintip sambil melirik, lalu menyapa.
  useEffect(() => {
    if (view !== "opening" || phase !== "white") return;
    setExpression("curious");
    const t = setTimeout(() => setExpression(mood("opening")), stage.current?.still ? 0 : 1800);
    return () => clearTimeout(t);
  }, [view, phase]);

  const start = async () => {
    if (busy.current) return;
    busy.current = true;
    flushSync(() => { setReaction(null); setPhase("out"); });
    // Ruangan terlihat begitu layar putih mengecil, jadi gambarnya harus sudah siap.
    const images = [...document.querySelectorAll<HTMLImageElement>("#stage [data-p='.35'] img, #stage [data-p='1'] img")];
    await Promise.all([stage.current?.closeOpening(), Promise.race([Promise.allSettled(images.map((i) => i.decode())), wait(2500)])]);
    busy.current = false;
    setHomeEvent("home");
    setExpression(mood("home"));
    setView("home");
  };

  /** Taro disentuh. Reaksinya sementara, setelah itu ekspresinya kembali mengikuti layar. */
  const pokes = useRef({ times: [] as number[], turns: {} as Record<string, number>, timer: undefined as ReturnType<typeof setTimeout> | undefined });
  const poke = (zone: string, x: number, y: number) => {
    if (busy.current) return;
    const p = pokes.current, now = performance.now();
    p.times = [...p.times.filter((t) => now - t < 5000), now];
    const many = p.times.length >= 7;
    if (many) p.times = [];
    const id = many ? "bertubi" : zone, turn = p.turns[id] ?? 0;
    p.turns[id] = turn + 1;
    const r = reactTo(id, turn);
    setReaction({ ...r, key: now });
    stage.current?.react(r.motion, x, y);
    clearTimeout(p.timer);
    p.timer = setTimeout(() => setReaction(null), 1500 + r.line.length * 55);
  };
  useEffect(() => {
    const p = pokes.current;
    return () => { clearTimeout(p.timer); setReaction(null); };
  }, [view]);
  const face = reaction?.expression ?? expression;

  // Kartu menu dibagikan setiap kali menu terbuka.
  useLayoutEffect(() => {
    if (view !== "home") return;
    setChosen(null);
    stage.current?.setPanel(panel.current);
    stage.current?.dealMenu([...document.querySelectorAll<HTMLElement>(".game")]);
  }, [view]);

  const goHome = useCallback((event = "home") => change(() => {
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    setHomeEvent(event);
    setExpression(mood(event));
    setSpread(SINGLE);
    setQuestion("");
    deal();
    setView("home");
  }), [change, deal]);

  // Taro mengantuk kalau beranda didiamkan.
  useEffect(() => {
    if (view !== "home") return;
    let t: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(t);
      setHomeEvent((e) => { if (e !== "idle") return e; setExpression("happy"); return "home"; });
      t = setTimeout(() => { setHomeEvent("idle"); setExpression("sleepy"); }, IDLE_MS);
    };
    arm();
    const events = ["pointermove", "pointerdown", "keydown"] as const;
    for (const e of events) addEventListener(e, arm);
    return () => { clearTimeout(t); for (const e of events) removeEventListener(e, arm); };
  }, [view]);

  const begin = (s: Spread) => {
    setSpread(s);
    // Kartu harian yang sudah diambil hari ini dibuka lagi, bukan dikocok ulang.
    const saved = s.category === "harian" ? todaysCard(cards) : null;
    if (saved) { setDeck([saved]); setPicked([0]); setExpression(mood("daily-done")); setView("result"); return; }
    setExpression(mood(`intro:${s.spread_id}`)); setView("intro");
  };
  const choose = async (s: Spread, card: HTMLElement) => {
    if (busy.current) return;
    busy.current = true;
    flushSync(() => { setChosen(s.spread_id); setLeaving(true); setExpression("surprised"); });
    await stage.current?.choose(card);
    flushSync(() => { setLeaving(false); begin(s); });
    busy.current = false;
  };
  const toPick = () => { setExpression(mood("pick")); setView("pick"); };
  const startPicking = () => change(toPick);

  const pick = async (i: number) => {
    const s = stage.current;
    if (!s || busy.current || picked.includes(i) || !deck[i] || view !== "pick") return;
    busy.current = true;
    const from = s.where(i);
    if (daily) saveDaily(deck[i]);
    const img = new Image();
    img.src = deck[i].card.image_asset;
    await img.decode().catch(() => {});
    flushSync(() => { setPicked([...picked, i]); setExpression(mood("reveal")); setView("flying"); });
    // Panel bacaan sudah terpasang (belum terlihat), jadi ukurannya bisa dipakai untuk menata panggung.
    s.setPanel(panel.current);
    await s.fly(from);
    busy.current = false;
    setExpression(mood("read"));
    setView("reading");
  };

  /** Kartu yang sudah dibaca pindah ke tempatnya, lalu pilih kartu berikutnya. */
  const nextCard = async () => {
    if (busy.current) return;
    busy.current = true;
    flushSync(() => { setStowing(true); setExpression(mood("pick")); setView("pick"); });
    stage.current?.setPanel(panel.current);
    const slot = document.querySelector<HTMLElement>(`[data-slot="${step}"]`);
    const done = slot && (await stage.current?.leave(slot));
    flushSync(() => setStowing(false));
    done?.();
    busy.current = false;
  };

  const again = async () => {
    if (busy.current) return;
    if (view === "reading") {
      busy.current = true;
      flushSync(() => { setStowing(true); setExpression(mood("pick")); setView("pick"); });
      const done = await stage.current?.leave(picked[picked.length - 1]);
      flushSync(() => { setStowing(false); deal(); });
      done?.();
      busy.current = false;
    } else change(() => { deal(); toPick(); });
  };

  const showResult = () => change(() => { setExpression(mood("result")); setView("result"); });

  /** Meninggalkan permainan di tengah jalan membuat Taro sedikit kecewa, selain itu biasa saja. */
  const unfinished = view === "intro" || view === "pick" || (view === "reading" && !complete);
  const leaveGame = () => goHome(unfinished ? "cancel" : "home");

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (view !== "opening" && view !== "home" && view !== "flying") goHome(unfinished ? "cancel" : "home");
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [view, unfinished, goHome]);

  const inReading = view === "flying" || view === "reading";
  const showCard = inReading || stowing;
  const overlay = view === "result" || isPage(view);
  const position = spread.positions[Math.max(step, 0)];

  return (
    <div ref={root} className={`app v-${view}${view === "opening" ? ` o-${phase}` : ""}${leaving ? " leaving" : ""}${reaction ? " reacting" : ""}${showCard ? " showcard" : ""}`}>
      <Room expression={face} talking={talking} used={picked} active={view === "pick" && !stowing && !leaving} onPick={pick} onPoke={["home", "intro", "pick", "reading"].includes(view) && !leaving ? poke : null} />

      <header>
        {view === "home"
          ? <button type="button" className="logo" onClick={() => change(() => { setPhase("white"); setReopened(true); setView("opening"); })} aria-label="TaroCat, lihat halaman pembuka">TaroCat</button>
          : <BackButton onClick={leaveGame} />}
        {(view === "home" || overlay) && (
          <nav aria-label="Menu">
            <a href="#pustaka" aria-current={view === "library" ? "page" : undefined}>Pustaka</a>
            <a href="#cara-main" aria-current={view === "help" ? "page" : undefined}>Cara main</a>
          </nav>
        )}
      </header>

      {view === "opening" && <Opening phase={phase} again={reopened} expression={face} talking={talking} reply={reaction?.line} onTalk={setTalking} onPoke={poke} onStart={start} />}

      {reaction && view !== "opening" && view !== "home" && <div className="bubble say" key={reaction.key}><Speech parts={[reaction.line]} delay={60} onTalk={setTalking} /></div>}

      {view === "home" && <Credit />}
      {view === "home" && <Menu ref={panel} spreads={spreads} line={taroFor(homeEvent).dialogue_text} reply={reaction?.line} chosen={chosen} onTalk={setTalking} onChoose={choose} />}

      {view === "intro" && (
        <main ref={panel} className="panel split" key="intro">
          <div>
            <h1>{spread.spread_name}</h1>
            <Speech parts={[taroFor(`intro:${spread.spread_id}`).dialogue_text]} onTalk={setTalking} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); startPicking(); }}>
            {!daily && <>
            <label htmlFor="pertanyaan">Pertanyaanmu (boleh kosong)</label>
            <input id="pertanyaan" maxLength={120} autoComplete="off" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={ASK[spread.category]} />
            </>}
            <button type="submit" className="btn" data-focus="">Mulai pilih kartu</button>
          </form>
        </main>
      )}

      {view === "pick" && (
        <main ref={panel} className="panel split" key="pick">
          <div>
            <h1>{spread.card_count > 1 ? `Pilih kartu untuk “${spread.positions[Math.min(drawn.length, spread.card_count - 1)].label}”` : "Pilih satu kartu"}</h1>
            <Speech parts={[taroFor("pick").dialogue_text]} onTalk={setTalking} />
            <button type="button" className="btn" data-focus="" onClick={() => pick(stage.current!.nearest(picked))}>Pilihkan untukku</button>
          </div>
          {spread.card_count > 1 && (
            <ol className="slots" aria-label="Kartu yang sudah diambil">
              {spread.positions.map((p, i) => {
                const d = drawn[i], hide = stowing && i === step;
                return (
                  <li key={p.id}>
                    <span data-slot={i} className={d ? "slot full" : "slot"}>
                      {d && <img src={d.card.image_asset} alt={`${d.card.name}, ${ORIENTATION_LABEL[d.orientation].toLowerCase()}`} className={d.orientation} style={{ visibility: hide ? "hidden" : undefined }} />}
                    </span>
                    {p.label}
                  </li>
                );
              })}
            </ol>
          )}
        </main>
      )}

      <div id="flip" aria-hidden="true">
        <div id="flip-in">
          <img src="kartu/punggung.webp" alt="" className="back" />
          {current && <img key={current.card.card_id} src={current.card.image_asset} alt="" decoding="sync" className={`front ${current.orientation}`} />}
        </div>
      </div>

      {inReading && current && (
        <main ref={panel} className="panel reading" key={`read-${step}`} inert={view === "flying"}>
          <div className="title">
            {spread.card_count > 1 && <p className="pos">{position.label}, kartu {step + 1} dari {spread.card_count}</p>}
            {answer && <p className="answer">{answer.label}</p>}
            <h1>{current.card.name}</h1>
            <p className="kw"><b>{ORIENTATION_LABEL[current.orientation]}.</b> {keywords(current).join(", ")}</p>
          </div>
          <div className="body">
            {view === "reading" ? (
              <Speech parts={[interpret(current, position, spread), current.card.joke]} onTalk={setTalking} onPart={(i) => setExpression(mood(i ? "joke" : "read"))} onDone={() => setTimeout(() => setExpression((e) => (e === "laughing" ? "happy" : e)), 1800)} />
            ) : (
              <div className="speech ghost"><p>{interpret(current, position, spread)}</p><p>{current.card.joke}</p></div>
            )}
            {complete && spread.card_count === 1 && <p className="fine">{DISCLAIMER}</p>}
          </div>
          <div className="row">
            {!complete && <button type="button" className="btn" data-focus={view === "reading" ? "" : undefined} onClick={nextCard}>Ambil kartu berikutnya</button>}
            {complete && spread.card_count > 1 && <button type="button" className="btn" data-focus={view === "reading" ? "" : undefined} onClick={showResult}>Lihat rangkuman</button>}
            {complete && spread.card_count === 1 && (
              <>
                <button type="button" className="btn" data-focus={view === "reading" ? "" : undefined} onClick={daily ? () => goHome() : again}>{daily ? "Kembali ke menu" : "Main lagi"}</button>
                <ShareButton text={shareText(drawn, spread, question.trim())} />
              </>
            )}
          </div>
        </main>
      )}

      {overlay && (
        <div className="sheet" key={view}>
          <main className="paper">
            {view === "library" && <Library cards={cards} />}
            {view === "help" && <Help spreads={spreads} />}
            {view === "result" && (
              <Result drawn={drawn} spread={spread} question={question.trim()} closing={taroFor(daily ? "daily-done" : "result").dialogue_text}>
                {daily
                  ? <button type="button" className="btn" data-focus="" onClick={() => goHome()}>Kembali ke menu</button>
                  : <button type="button" className="btn" data-focus="" onClick={again}>Main lagi</button>}
              </Result>
            )}
            {view !== "result" && <button type="button" className="btn" onClick={() => goHome()}>Kembali ke menu</button>}
          </main>
        </div>
      )}
    </div>
  );
}
