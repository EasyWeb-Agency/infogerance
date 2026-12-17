import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getPayload } from "payload";
import config from "@payload-config";
import { placeOf } from "../lib/billing";
import { SECTORS, SERVICES } from "./services";
import { seedProspectionTemplates } from "./prospection-templates";
import { applyBillingGrid } from "./billing-grid";
import { sql } from "@payloadcms/db-postgres";

/**
 * Données de départ de Quel Infogérant. Idempotent : relancer le script met à jour au lieu de dupliquer.
 * SEED_SAFE=1 (utilisé au déploiement) : n'ajoute que ce qui manque, ne touche jamais aux contenus
 * déjà présents ni modifiés dans l'admin.
 */
const SAFE = process.env.SEED_SAFE === "1";
const dirname = path.dirname(fileURLToPath(import.meta.url));
const payload = await getPayload({ config });

type Col = "categories" | "sectors" | "providers";
async function upsert(
  collection: Col,
  slug: string,
  data: Record<string, unknown>,
) {
  const found = await payload.find({
    collection,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (found.docs[0]) {
    if (SAFE) return found.docs[0];
    return payload.update({
      collection,
      id: found.docs[0].id,
      data: { ...data, slug } as never,
      overrideAccess: true,
    });
  }
  return payload.create({
    collection,
    data: { ...data, slug } as never,
    overrideAccess: true,
  });
}

// 1. Services : hubs d'abord (les sous-services ont besoin de l'id du parent).
const servicePath: Record<string, number> = {};
for (const s of [...SERVICES].sort(
  (a, b) => Number(!!a.parent) - Number(!!b.parent),
)) {
  const slug = s.parent ? `${s.parent}-${s.slug}` : s.slug;
  const doc = await upsert("categories", slug, {
    name: s.name,
    parent: s.parent ? servicePath[s.parent] : undefined,
    inheritProviders: !!s.inherit,
    wave: "V1",
    seo: { h1: s.h1, ...(s.title ? { title: s.title } : {}) },
  });
  const p =
    (doc as { path?: string }).path ||
    (s.parent ? `${s.parent}/${s.slug}` : s.slug);
  servicePath[p] = doc.id as number;
}
console.log(`Services : ${Object.keys(servicePath).length}`);

// 2. Secteurs clients
const sectorId: Record<string, number> = {};
for (const s of SECTORS)
  sectorId[s.slug] = (await upsert("sectors", s.slug, { name: s.name }))
    .id as number;

// 3. Prestataires : base V1 (Google Maps + site web, 09/12/2026). « Cible sûre » et cyber publiés, « probables » en brouillon.
type SeedProvider = {
  name: string;
  slug: string;
  website?: string;
  phone?: string;
  email?: string;
  city?: string;
  postcode?: string;
  types: string[];
  categories?: string[];
  sectors?: string[];
  summary?: string;
  status: "published" | "draft";
};
const providers = JSON.parse(
  await fs.readFile(path.join(dirname, "providers-v1.json"), "utf8"),
) as SeedProvider[];
let created = 0;
// Une seule requête pour connaître les fiches déjà en base (le seed tourne à chaque déploiement).
const existing = new Set(
  (
    await payload.find({ collection: "providers", limit: 100000, depth: 0, pagination: false, select: { slug: true }, overrideAccess: true })
  ).docs.map((d) => d.slug),
);
for (const p of providers) {
  // Les fiches déjà en base (modifiées par l'équipe ou revendiquées) ne sont jamais écrasées.
  if (existing.has(p.slug)) continue;
  const { region } = placeOf(p.postcode);
  try {
    await payload.create({
      collection: "providers",
      overrideAccess: true,
      data: {
        name: p.name,
        slug: p.slug,
        types: p.types as never,
        summary: p.summary,
        city: p.city,
        postcode: p.postcode,
        region: (region ?? undefined) as never,
        website: p.website,
        phone: p.phone,
        email: p.email,
        categories: (p.categories ?? [])
          .map((c) => servicePath[c])
          .filter(Boolean),
        sectors: (p.sectors ?? []).map((s) => sectorId[s]).filter(Boolean),
        status: p.status,
        plan: "free",
        sources: p.website
          ? [
              {
                label: "Site de l’entreprise",
                url: p.website,
                checkedAt: "2026-12-09",
              },
            ]
          : [],
      },
      context: { skipEmails: true },
    });
    created++;
  } catch (err) {
    const data = (
      err as { data?: { errors?: { path?: string; message?: string }[] } }
    ).data;
    console.warn(
      `Prestataire ignoré : ${p.name}`,
      JSON.stringify(data?.errors ?? String(err)),
    );
  }
}
console.log(
  `Prestataires : ${created} créés (${providers.length} dans la base V1)`,
);

// Notes Google (extraction Google Maps du 09/12/2026) : une seule requête, ne remplit que les fiches sans note.
{
  const g = JSON.parse(await fs.readFile(path.join(dirname, "google-ratings.json"), "utf8")) as {
    date: string;
    ratings: Record<string, [string, number | null, number]>;
  };
  const rows = Object.entries(g.ratings).map(([slug, [placeId, rating, reviews]]) => ({ slug, placeId, rating, reviews }));
  const res = await payload.db.drizzle.execute(sql`
    UPDATE providers p SET
      google_place_id = r."placeId",
      google_rating = r.rating,
      google_reviews = r.reviews,
      google_checked_at = ${g.date}::timestamptz
    FROM json_to_recordset(${JSON.stringify(rows)}::json) AS r(slug text, "placeId" text, rating numeric, reviews numeric)
    WHERE p.slug = r.slug AND p.google_place_id IS NULL`);
  console.log(`Notes Google : ${(res as { rowCount?: number }).rowCount ?? 0} fiches complétées`);
}

await applyBillingGrid(payload);
await seedProspectionTemplates(payload);
console.log("Seed terminé");
process.exit(0);
