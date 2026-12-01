import { NextResponse } from "next/server";
import { queryDatabase } from "@/lib/database";
import { FULL_COLLECTION } from "@/lib/full-collection";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // A bundle grants one row per book. Count buyers only after a complete paid order.
    const [row] = await queryDatabase<{ buyers: number }>(
      `select count(distinct buyer)::int as buyers from (
         select lower(trim(email)) as buyer, flow_order
         from commerce.ebook_purchases
         where purchased_at >= $1::timestamptz and purchased_at < $4::timestamptz
           and flow_order is not null
         group by lower(trim(email)), flow_order
         having count(*) = cardinality($2::text[]) and count(distinct resource) = cardinality($2::text[])
           and bool_and(resource = any($2::text[])) and sum(amount) = $3
       ) as complete_orders`,
      [FULL_COLLECTION.startsAt, [...FULL_COLLECTION.resources], FULL_COLLECTION.price, FULL_COLLECTION.endsAt],
    );
    return NextResponse.json({ buyers: row.buyers }, { headers: { "Cache-Control": "public, s-maxage=60" } });
  } catch {
    return NextResponse.json({ error: "Conteo no disponible." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
