import { getDatabase } from "@netlify/database";

const CATS = ["Work","Family","Health","Money","Learning","Adventure","Love","Rest"];
const clean = (s:any,n:number)=>String(s??"").trim().slice(0,n);
const code = ()=>Math.random().toString(36).slice(2,8).toUpperCase();

export default async (req: Request) => {
  const db = getDatabase();
  const url = new URL(req.url);
  try {
    if (req.method === "POST") {
      const b = await req.json();
      const name = clean(b.name,40), headline = clean(b.headline,90);
      const moments = Array.isArray(b.moments) ? b.moments.slice(0,24) : [];
      if (!name || moments.length < 3) return Response.json({error:"Add your name and at least 3 moments."},{status:400});
      let c = code();
      const [rev] = await db.sql`INSERT INTO reviews (code,name,headline) VALUES (${c},${name},${headline||"My 2026, unwrapped"}) RETURNING id,code`;
      for (const m of moments) {
        const month = Math.min(12,Math.max(1,parseInt(m.month)||1));
        const energy = Math.min(10,Math.max(1,parseInt(m.energy)||5));
        const cat = CATS.includes(m.category)?m.category:"Adventure";
        const title = clean(m.title,80); if(!title) continue;
        await db.sql`INSERT INTO moments (review_id,month,title,category,energy) VALUES (${rev.id},${month},${title},${cat},${energy})`;
      }
      return Response.json({code:rev.code});
    }
    const c = clean(url.searchParams.get("code"),12).toUpperCase();
    if (c) {
      const [rev] = await db.sql`SELECT id,code,name,headline,created_at FROM reviews WHERE code=${c}`;
      if (!rev) return Response.json({error:"Review not found"},{status:404});
      const moments = await db.sql`SELECT month,title,category,energy FROM moments WHERE review_id=${rev.id} ORDER BY month,id`;
      const [stats] = await db.sql`
        SELECT COUNT(*)::int AS total, ROUND(AVG(energy)::numeric,1) AS avg_energy,
          MAX(energy)::int AS peak_energy,
          (SELECT category FROM moments WHERE review_id=${rev.id} GROUP BY category ORDER BY COUNT(*) DESC, AVG(energy) DESC LIMIT 1) AS top_category,
          (SELECT month FROM moments WHERE review_id=${rev.id} GROUP BY month ORDER BY AVG(energy) DESC LIMIT 1) AS best_month,
          (SELECT COUNT(DISTINCT month)::int FROM moments WHERE review_id=${rev.id}) AS active_months
        FROM moments WHERE review_id=${rev.id}`;
      const byMonth = await db.sql`SELECT month, COUNT(*)::int AS n, ROUND(AVG(energy)::numeric,1) AS avg FROM moments WHERE review_id=${rev.id} GROUP BY month ORDER BY month`;
      const byCat = await db.sql`SELECT category, COUNT(*)::int AS n, ROUND(AVG(energy)::numeric,1) AS avg FROM moments WHERE review_id=${rev.id} GROUP BY category ORDER BY n DESC`;
      return Response.json({review:rev,moments,stats,byMonth,byCat});
    }
    const [totals] = await db.sql`SELECT (SELECT COUNT(*)::int FROM reviews) AS reviews,(SELECT COUNT(*)::int FROM moments) AS moments`;
    const recent = await db.sql`SELECT r.code,r.name,r.headline,COUNT(m.id)::int AS n FROM reviews r LEFT JOIN moments m ON m.review_id=r.id GROUP BY r.id ORDER BY r.created_at DESC LIMIT 12`;
    const catTotals = await db.sql`SELECT category,COUNT(*)::int AS n FROM moments GROUP BY category ORDER BY n DESC`;
    return Response.json({totals,recent,catTotals});
  } catch(e:any){ return Response.json({error:String(e?.message||e)},{status:500}); }
};
