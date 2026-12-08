import { db } from "@/lib/db";

// 바이어 데이터 읽기 — Supabase DB(Buyer 표)에서 읽는다. 서버에서만 부른다.
export type Grade = "S" | "A" | "B" | "C";

export type Buyer = {
  id: string;
  name: string;
  countryCode: string;
  countryKo: string;
  region: string;
  industry: string;
  paymentMethod: string;
  termsDays: number;
  openArUsd: number;
  overdueUsd: number;
  pctAr31p: number | null; // 0–1 · 채권이 0이면 null
  oldestOpenDays: number;
  avgDaysLate12m: number | null; // 최근 1년 외상 거래가 없으면 null
  pd30d: number; // 0–1
  grade: Grade;
  signals: string[];
};

// DB의 grade 칸은 String이라, 화면 쪽 형(Grade)으로 맞춰 돌려준다(값은 그대로).
export async function getBuyers(): Promise<Buyer[]> {
  const rows = await db().buyer.findMany({ orderBy: { id: "asc" } });
  return rows as Buyer[];
}

export async function getBuyer(id: string): Promise<Buyer | null> {
  const row = await db().buyer.findUnique({ where: { id: id.toUpperCase() } });
  return row as Buyer | null;
}
