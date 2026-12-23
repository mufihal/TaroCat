import type { ReactNode } from "react";
import { answerOf, DISCLAIMER, interpret, keywords, ORIENTATION_LABEL, shareText, summarize } from "../lib/interpret";
import type { Drawn, Spread } from "../lib/types";
import ShareButton from "./ShareButton";

/** Hasil lengkap sebuah bacaan. */
export default function Result({ drawn, spread, question, closing, children }: {
  drawn: Drawn[];
  spread: Spread;
  question: string;
  closing?: string;
  children: ReactNode;
}) {
  const summary = summarize(drawn, spread);
  return (
    <div className="result">
      <h1>{spread.result_title}</h1>
      {question && <p className="ask">Pertanyaanmu: {question}</p>}
      <ol className={drawn.length === 1 ? "single" : undefined}>
        {drawn.map((d, i) => {
          const position = spread.positions[i], answer = answerOf(d, spread);
          return (
            <li key={d.card.card_id}>
              <img src={d.card.image_asset} alt="" width={420} height={680} className={d.orientation} />
              <div>
                {(answer || drawn.length > 1) && <h2 className={answer ? "answer" : undefined}>{answer?.label ?? position.label}</h2>}
                <h3>{d.card.name}</h3>
                <p className="kw"><b>{ORIENTATION_LABEL[d.orientation]}.</b> {keywords(d).join(", ")}</p>
                <p>{interpret(d, position, spread)}</p>
                {drawn.length === 1 && <p className="joke">{d.card.joke}</p>}
                <p className="think">{position.question}</p>
              </div>
            </li>
          );
        })}
      </ol>
      {(summary.length > 0 || closing) && (
        <section>
          {summary.length > 0 && <><h2>Rangkuman Taro</h2><p>{summary.join(" ")}</p></>}
          {closing && <p className="joke">{closing}</p>}
        </section>
      )}
      <div className="row">
        {children}
        <ShareButton text={shareText(drawn, spread, question)} />
      </div>
      <p className="fine">{DISCLAIMER}</p>
    </div>
  );
}
