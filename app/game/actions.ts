"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { SaveState } from "@/components/RiskGame";

const ROUNDS = 10;

// 점수 남기기 — 브라우저가 보낸 점수는 믿지 않고, 고른 답을 DB의 위험 점수로 다시 채점한다.
export async function saveScore(prev: SaveState, formData: FormData): Promise<SaveState> {
  const nickname = String(formData.get("nickname") ?? "").trim();
  if (nickname.length === 0) return { ok: false, message: "별명을 적어 주세요" };
  if (nickname.length > 20) return { ok: false, message: "별명은 20자 이내로 적어 주세요" };

  let answers: { a: string; b: string; pick: string }[];
  try {
    answers = JSON.parse(String(formData.get("answers") ?? "[]"));
  } catch {
    return { ok: false, message: "답을 읽지 못했습니다 — 다시 해 주세요" };
  }
  const valid =
    Array.isArray(answers) &&
    answers.length === ROUNDS &&
    answers.every(
      (x) =>
        x && typeof x.a === "string" && typeof x.b === "string" && x.a !== x.b && (x.pick === x.a || x.pick === x.b),
    );
  if (!valid) return { ok: false, message: "10문제를 모두 풀어 주세요" };

  try {
    const ids = [...new Set(answers.flatMap((x) => [x.a, x.b]))];
    const rows = await db().buyer.findMany({ where: { id: { in: ids } }, select: { id: true, pd30d: true } });
    const pd = new Map(rows.map((r) => [r.id, r.pd30d]));
    if (pd.size !== ids.length) return { ok: false, message: "바이어를 찾을 수 없습니다 — 다시 해 주세요" };

    const score = answers.filter((x) => {
      const other = x.pick === x.a ? x.b : x.a;
      return (pd.get(x.pick) ?? 0) > (pd.get(other) ?? 0);
    }).length;

    await db().gameScore.create({ data: { nickname, score } });
    revalidatePath("/game");
    return { ok: true, message: `${score}/${ROUNDS}점을 순위표에 남겼습니다` };
  } catch {
    return { ok: false, message: "저장하지 못했습니다 — 잠시 뒤 다시 눌러 주세요" };
  }
}
