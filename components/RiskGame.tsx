"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { saveScore } from "@/app/game/actions";
import GradeBadge from "@/components/GradeBadge";
import Notice from "@/components/Notice";
import { pct, usd } from "@/lib/format";

// '누가 더 위험할까?' 게임 — 화면 움직임만. 채점 · 저장은 서버 액션(saveScore)이 다시 한다.
export type SaveState = { ok: boolean; message: string };

export type GameCard = {
  id: string;
  name: string;
  countryKo: string;
  industry: string;
  paymentMethod: string;
  openArUsd: number;
  overdueUsd: number;
  firstSignal: string;
  pd30d: number;
  grade: string;
};

export type GamePair = { a: GameCard; b: GameCard };

export default function RiskGame({ pairs }: { pairs: GamePair[] }) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState<string[]>([]);
  const [state, formAction, pending] = useActionState(saveScore, { ok: false, message: "" });

  const total = pairs.length;
  const done = picks.length === total;
  const revealed = picks.length > idx;
  const pair = pairs[Math.min(idx, total - 1)];
  const riskier = (p: GamePair) => (p.a.pd30d > p.b.pd30d ? p.a.id : p.b.id);
  const score = picks.filter((pick, i) => pick === riskier(pairs[i])).length;

  function choose(id: string) {
    if (revealed) return;
    setPicks([...picks, id]);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  }

  const answers = JSON.stringify(pairs.map((p, i) => ({ a: p.a.id, b: p.b.id, pick: picks[i] ?? "" })));

  return (
    <div className="space-y-4">
      <p className="num text-sm text-muted">
        {done ? `끝 · ${total}문제` : `${idx + 1}/${total}문제`} · 맞힌 수 {score}
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[pair.a, pair.b].map((c) => {
            const picked = picks[idx] === c.id;
            const isAnswer = riskier(pair) === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => choose(c.id)}
                disabled={revealed}
                aria-pressed={picked}
                className={`min-h-11 rounded-lg border p-4 text-left ${
                  revealed && isAnswer ? "border-accent" : "border-line"
                } ${revealed ? "" : "hover:bg-surface"} bg-bg`}
              >
                <span className="block font-semibold text-ink">{c.name}</span>
                <span className="block text-sm text-muted">
                  {c.countryKo} · {c.industry} · {c.paymentMethod}
                </span>
                <span className="num mt-2 block text-sm text-ink">
                  채권 {usd(c.openArUsd)} · 연체 {usd(c.overdueUsd)}
                </span>
                <span className="mt-1 block text-sm text-ink">첫 신호: {c.firstSignal}</span>
                {revealed ? (
                  <span className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <GradeBadge grade={c.grade} />
                    <span className="num text-ink">위험 점수 {pct(c.pd30d)}</span>
                    {isAnswer ? <span className="font-semibold text-accent">더 위험</span> : null}
                    {picked ? <span className="text-muted">내가 고름</span> : null}
                  </span>
                ) : null}
              </button>
            );
          })}
      </div>

      {revealed ? (
        <p className={`font-semibold ${picks[idx] === riskier(pair) ? "text-accent" : "text-warn"}`}>
          {picks[idx] === riskier(pair) ? "정답입니다" : "아쉽습니다 — 다른 쪽이 더 위험합니다"}
        </p>
      ) : (
        <p className="text-sm text-muted">더 위험해 보이는 바이어를 눌러 주세요.</p>
      )}

      {revealed && idx < total - 1 ? (
        <button
          type="button"
          onClick={() => setIdx(idx + 1)}
          className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 font-semibold text-white"
        >
          다음 문제
        </button>
      ) : null}

      {done ? (
        <form onSubmit={onSubmit} className="space-y-3 rounded-lg border border-line p-4">
          <p className="num text-lg font-semibold text-ink">
            {score}/{total}점
          </p>
          <input type="hidden" name="answers" value={answers} />
          <div>
            <label htmlFor="game-nickname" className="text-sm text-muted">
              별명
            </label>
            <input
              id="game-nickname"
              name="nickname"
              type="text"
              placeholder="실명 대신 별명"
              className="mt-1 block min-h-11 w-full rounded-md border border-line bg-bg px-2 text-ink"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={pending || state.ok}
              className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 font-semibold text-white disabled:opacity-60"
            >
              {pending ? "저장 중…" : "점수 남기기"}
            </button>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-accent hover:bg-surface"
            >
              다시 하기
            </button>
          </div>
          {state.message ? <Notice tone={state.ok ? "ok" : "warn"} title={state.message} /> : null}
        </form>
      ) : null}
    </div>
  );
}
