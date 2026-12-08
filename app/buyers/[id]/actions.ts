"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { REVIEW_STATUSES } from "@/lib/reviews";
import type { ReviewState } from "@/components/ReviewForm";

// 확인 기록 쓰기 — 검사는 서버가 한다(브라우저 검사는 건너뛸 수 있다).
export async function addReview(prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const buyerId = String(formData.get("buyerId") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  const memo = String(formData.get("memo") ?? "").trim();
  const reviewer = String(formData.get("reviewer") ?? "").trim();

  const fail = (message: string): ReviewState => ({ ok: false, message });

  if (!(REVIEW_STATUSES as readonly string[]).includes(status)) return fail("상태를 골라 주세요");
  if (memo.length === 0) return fail("메모를 적어 주세요");
  if (memo.length > 200) return fail("메모는 200자 이내로 적어 주세요");
  if (reviewer.length === 0) return fail("확인한 사람(별명)을 적어 주세요");
  if (reviewer.length > 20) return fail("별명은 20자 이내로 적어 주세요");

  try {
    const buyer = await db().buyer.findUnique({ where: { id: buyerId }, select: { id: true } });
    if (!buyer) return fail("바이어를 찾을 수 없습니다");

    await db().review.create({ data: { buyerId, status, memo, reviewer } });
  } catch {
    return fail("저장하지 못했습니다 — 잠시 뒤 다시 눌러 주세요");
  }

  revalidatePath(`/buyers/${buyerId}`);
  revalidatePath("/");
  return { ok: true, message: "저장했습니다 — 새로 고쳐도 남아 있습니다" };
}
