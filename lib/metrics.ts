import type { Buyer, Grade } from "@/lib/buyers";

// 계산만 하는 순수 함수. 화면 글자는 만들지 않는다(형식은 lib/format.ts).
// 등급은 데이터의 grade 칸 그대로 — pd30d로 다시 매기지 않는다.

export const GRADES: Grade[] = ["S", "A", "B", "C"];

const sum = (list: Buyer[], pick: (b: Buyer) => number) => list.reduce((s, b) => s + pick(b), 0);
const ratio = (part: number, whole: number) => (whole > 0 ? part / whole : null);

/** 위험 순 정렬: pd30d 큰 순, 같으면 id 순 */
export function byRisk(a: Buyer, b: Buyer): number {
  if (b.pd30d !== a.pd30d) return b.pd30d - a.pd30d;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function kpis(buyers: Buyer[]) {
  const c = buyers.filter((b) => b.grade === "C");
  const arAll = sum(buyers, (b) => b.openArUsd);
  const arC = sum(c, (b) => b.openArUsd);
  return {
    cCount: c.length,
    cArUsd: arC,
    cShare: ratio(arC, arAll),
    arUsd: arAll,
    count: buyers.length,
    overdueUsd: sum(buyers, (b) => b.overdueUsd),
    overdueCount: buyers.filter((b) => b.overdueUsd > 0).length,
  };
}

export function gradeCounts(buyers: Buyer[]): { grade: Grade; count: number }[] {
  return GRADES.map((grade) => ({ grade, count: buyers.filter((b) => b.grade === grade).length }));
}

export function topRisk(buyers: Buyer[], n = 10): Buyer[] {
  return [...buyers].sort(byRisk).slice(0, n);
}

export function byRegion(buyers: Buyer[]) {
  const map = new Map<string, Buyer[]>();
  for (const b of buyers) map.set(b.region, [...(map.get(b.region) ?? []), b]);
  return [...map.entries()]
    .map(([region, list]) => {
      const arUsd = sum(list, (b) => b.openArUsd);
      const cArUsd = sum(
        list.filter((b) => b.grade === "C"),
        (b) => b.openArUsd,
      );
      return { region, count: list.length, arUsd, cArUsd, cShare: ratio(cArUsd, arUsd) };
    })
    .sort((a, b) => b.arUsd - a.arUsd);
}

export function isGrade(v: unknown): v is Grade {
  return typeof v === "string" && (GRADES as string[]).includes(v);
}

export function filterByGrade(buyers: Buyer[], grade?: string | null): Buyer[] {
  const list = isGrade(grade) ? buyers.filter((b) => b.grade === grade) : buyers;
  return [...list].sort(byRisk);
}
