import PageHeader from "@/components/PageHeader";
import RiskGame, { type GamePair } from "@/components/RiskGame";
import { getBuyers, type Buyer } from "@/lib/buyers";
import { int, kst } from "@/lib/format";
import { getTopScores } from "@/lib/scores";

export const dynamic = "force-dynamic";

export const metadata = { title: "누가 더 위험할까?" };

const ROUNDS = 10;

function card(b: Buyer) {
  return {
    id: b.id,
    name: b.name,
    countryKo: b.countryKo,
    industry: b.industry,
    paymentMethod: b.paymentMethod,
    openArUsd: b.openArUsd,
    overdueUsd: b.overdueUsd,
    firstSignal: b.signals[0] ?? "—",
    pd30d: b.pd30d,
    grade: b.grade,
  };
}

// 위험 점수가 서로 다른 두 곳씩 10쌍 — 한 판에 같은 바이어는 한 번만
function makePairs(buyers: Buyer[]): GamePair[] {
  const pool = [...buyers];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const pairs: GamePair[] = [];
  for (let i = 0; i + 1 < pool.length && pairs.length < ROUNDS; i += 2) {
    if (pool[i].pd30d !== pool[i + 1].pd30d) pairs.push({ a: card(pool[i]), b: card(pool[i + 1]) });
  }
  return pairs;
}

export default async function Page() {
  const [buyers, top] = await Promise.all([getBuyers(), getTopScores(10)]);
  const pairs = makePairs(buyers);
  const round = pairs.map((p) => `${p.a.id}${p.b.id}`).join("");

  return (
    <div className="space-y-8">
      <PageHeader
        title="누가 더 위험할까?"
        asof="2026-09-30 · (가상) 합성 데이터"
        line="두 바이어 가운데 위험 점수가 더 높은 쪽을 고릅니다. 10문제 · 정답은 데이터의 위험 점수로 가립니다."
      />

      <section aria-label="게임">
        {pairs.length === ROUNDS ? (
          <RiskGame key={round} pairs={pairs} />
        ) : (
          <p className="text-sm text-muted">문제를 만들 바이어가 모자랍니다 — 확인 필요</p>
        )}
      </section>

      <section aria-labelledby="ranking" className="space-y-3">
        <h2 id="ranking" className="text-lg font-semibold text-ink">
          순위표
        </h2>
        {top.length === 0 ? (
          <p className="text-sm text-muted">아직 남긴 점수가 없습니다</p>
        ) : (
          <ol className="divide-y divide-line rounded-lg border border-line">
            {top.map((s, i) => (
              <li key={s.id} className="flex items-center justify-between gap-3 p-3">
                <span className="min-w-0 break-words text-ink">
                  <span className="num mr-2 text-muted">{int(i + 1)}.</span>
                  {s.nickname}
                </span>
                <span className="num shrink-0 text-right">
                  <span className="block font-semibold text-ink">
                    {int(s.score)}/{ROUNDS}
                  </span>
                  <span className="block text-xs text-muted">{kst(s.createdAt)}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
