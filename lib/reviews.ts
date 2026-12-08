import { db } from "@/lib/db";

// 확인 기록 읽기 — 서버 전용(서버 컴포넌트 · 서버 액션에서만 부른다).

export const REVIEW_STATUSES = ["확인 필요", "확인 완료", "보류"] as const;

// 상태 배지: 색 + 글자(색만으로 구분하지 않는다)
const STATUS_STYLE: Record<string, string> = {
  "확인 필요": "border-warn text-warn",
  "확인 완료": "border-accent text-accent",
  보류: "border-line text-muted",
};

export function statusClass(status: string): string {
  return `inline-flex items-center rounded border px-1.5 text-sm font-semibold whitespace-nowrap ${
    STATUS_STYLE[status] ?? "border-line text-muted"
  }`;
}

const NEWEST_FIRST = [{ createdAt: "desc" as const }, { id: "desc" as const }];

/** 한 바이어의 확인 기록 — 최신이 위 */
export async function getReviews(buyerId: string, take = 20) {
  return db().review.findMany({ where: { buyerId }, orderBy: NEWEST_FIRST, take });
}

/** 모든 바이어의 최신 확인 기록 — 바이어 이름 포함 */
export async function getRecentReviews(take = 5) {
  return db().review.findMany({
    orderBy: NEWEST_FIRST,
    take,
    include: { buyer: { select: { name: true } } },
  });
}
