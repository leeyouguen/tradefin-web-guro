import { db } from "@/lib/db";

// 게임 순위표 읽기 — 서버 전용. 점수 높은 순, 같으면 먼저 남긴 사람이 위.
export async function getTopScores(take = 10) {
  return db().gameScore.findMany({
    orderBy: [{ score: "desc" }, { createdAt: "asc" }, { id: "asc" }],
    take,
  });
}
