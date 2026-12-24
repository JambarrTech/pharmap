import { loadEnvConfig } from "@next/env";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "../src/server/db";
import { dakarDateKey, addDaysIso } from "../src/lib/time";

loadEnvConfig(process.cwd());

const PLACES = [
  { name: "Pharmacie du Centre", kind: "ph", district: "Centre-ville", phone: "77 000 00 00", mapX: 49, mapY: 42, distanceM: 350, services: "Médicaments, conseils, tests rapides", openHour: 8, closeHour: 22, alwaysOpen: false, lat: 14.9498, lng: -16.8175 },
  { name: "Pharmacie de la Gare", kind: "ph", district: "Quartier de la Gare", phone: "77 000 00 01", mapX: 22, mapY: 34, distanceM: 1200, services: "Médicaments, matériel médical", openHour: 8, closeHour: 22, alwaysOpen: false, lat: 14.9525, lng: -16.824 },
  { name: "Pharmacie du Marché", kind: "ph", district: "Marché central", phone: "77 000 00 02", mapX: 74, mapY: 32, distanceM: 900, services: "Médicaments, produits de soin", openHour: 8, closeHour: 22, alwaysOpen: false, lat: 14.9482, lng: -16.8125 },
  { name: "Pharmacie des Baobabs", kind: "ph", district: "Quartier Nord", phone: "77 000 00 03", mapX: 62, mapY: 64, distanceM: 2100, services: "Médicaments, conseils", openHour: 8, closeHour: 22, alwaysOpen: false, lat: 14.9565, lng: -16.815 },
  { name: "Centre de santé [Nom]", kind: "cs", district: "Quartier [Nom]", phone: "77 000 00 04", mapX: 20, mapY: 62, distanceM: 1600, services: "Consultations, vaccination, soins de base", openHour: 8, closeHour: 17, alwaysOpen: false, lat: 14.954, lng: -16.828 },
  { name: "Hôpital de Tivaouane", kind: "ho", district: "Route de Thiès", phone: "77 000 00 05", mapX: 82, mapY: 68, distanceM: 2800, services: "Urgences, hospitalisation, maternité", openHour: 0, closeHour: 24, alwaysOpen: true, lat: 14.9445, lng: -16.8095 },
] as const;

const GARDE_NAMES = [
  "Pharmacie du Centre",
  "Pharmacie de la Gare",
  "Pharmacie du Marché",
  "Pharmacie des Baobabs",
  "Pharmacie du Centre",
  "Pharmacie de la Gare",
  "Pharmacie du Marché",
];

const ANNOUNCEMENTS = [
  { place: "Centre de santé [Nom]", tag: "Vaccination", title: "Vaccination gratuite des enfants", detail: "Chaque mercredi, de 8h à 12h.", color1: "#18B07A", color2: "#0B7A53", icon: "shield" as const },
  { place: "Pharmacie du Centre", tag: "Dépistage", title: "Test de glycémie gratuit", detail: "Ce samedi, de 9h à 13h, sans rendez-vous.", color1: "#27AFC4", color2: "#10667F", icon: "flask" as const },
  { place: "Hôpital de Tivaouane", tag: "Don du sang", title: "Collecte de sang à l'hôpital", detail: "Jeudi prochain, de 9h à 15h.", color1: "#EE6049", color2: "#B82E1B", icon: "drop" as const },
];

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.SEED_FORCE !== "1") {
    throw new Error("Seed refusé en production. Définis SEED_FORCE=1 pour forcer.");
  }
  const db = getDb();
  const [existing] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.places);
  if ((existing?.n ?? 0) > 0 && process.env.SEED_FORCE !== "1") {
    console.log("Seed ignoré: des lieux existent déjà. Utilise SEED_FORCE=1 pour réinitialiser.");
    return;
  }

  await db.transaction(async (tx) => {
    await tx.delete(schema.analyticsEvents);
    await tx.delete(schema.auditLog);
    await tx.delete(schema.awaMessages);
    await tx.delete(schema.awaConversations);
    await tx.delete(schema.changeRequests);
    await tx.delete(schema.dutyPublications);
    await tx.delete(schema.dutySchedule);
    await tx.delete(schema.placePhotos);
    await tx.delete(schema.placeHours);
    await tx.delete(schema.announcements);
    await tx.delete(schema.emergencyNumbers);
    await tx.delete(schema.sessions);
    await tx.delete(schema.users);
    await tx.delete(schema.otpCodes);
    await tx.delete(schema.settings);
    await tx.delete(schema.places);

    const created: { id: number; name: string }[] = [];
    for (const p of PLACES) {
      const [row] = await tx
        .insert(schema.places)
        .values({
          name: p.name,
          kind: p.kind,
          district: p.district,
          phone: p.phone,
          services: p.services,
          mapX: p.mapX,
          mapY: p.mapY,
          distanceM: p.distanceM,
          status: "published",
          geom: sql`ST_SetSRID(ST_MakePoint(${p.lng}, ${p.lat}), 4326)`,
        })
        .returning({ id: schema.places.id, name: schema.places.name });
      created.push(row);
      for (let day = 0; day < 7; day++) {
        await tx.insert(schema.placeHours).values({
          placeId: row.id,
          day,
          openHour: p.alwaysOpen ? 0 : p.openHour,
          closeHour: p.alwaysOpen ? 24 : p.closeHour,
          alwaysOpen: p.alwaysOpen,
        });
      }
    }

    const idByName = (name: string) => {
      const id = created.find((c) => c.name === name)?.id;
      if (!id) throw new Error(`Lieu introuvable: ${name}`);
      return id;
    };
    const base = dakarDateKey();
    for (let i = 0; i < GARDE_NAMES.length; i++) {
      await tx.insert(schema.dutySchedule).values({
        date: addDaysIso(base, i),
        placeId: idByName(GARDE_NAMES[i]),
        status: "published",
        publishedAt: new Date(),
      });
    }

    for (const a of ANNOUNCEMENTS) {
      await tx.insert(schema.announcements).values({
        placeId: idByName(a.place),
        tag: a.tag,
        title: a.title,
        detail: a.detail,
        icon: a.icon,
        color1: a.color1,
        color2: a.color2,
        status: "active",
        startsAt: new Date(),
        endsAt: new Date(Date.now() + 30 * 86400000),
        sortOrder: 0,
      });
    }

    await tx.insert(schema.emergencyNumbers).values([
      { label: "SAMU", number: "1515", icon: "ambulance", sortOrder: 0, active: true },
      { label: "Pompiers", number: "18", icon: "flame", sortOrder: 1, active: true },
      { label: "Police", number: "17", icon: "shield", sortOrder: 2, active: true },
    ]);

    await tx.insert(schema.settings).values([
      { key: "city", value: { name: "Tivaouane", center: [14.9507, -16.8187], timezone: "Africa/Dakar" } },
      { key: "rotation", value: { order: [], durationDays: 1, forbidConsecutive: true } },
      { key: "demo_banner", value: { enabled: false, label: "Maquette / Démonstration" } },
      { key: "support", value: { phone: "", whatsapp: "", email: "" } },
      { key: "awa", value: { welcome: "Bonjour, je suis Awa.", suggestions: ["Pharmacie de garde", "Ouvert maintenant", "Le plus proche", "Numéros d'urgence"], emergencyKeywords: ["urgence", "1515", "accident"] } },
    ]);

    const adminPhone = process.env.SEED_ADMIN_PHONE || "221770000000";
    await tx.insert(schema.users).values({
      phone: adminPhone,
      name: "Super admin",
      role: "super_admin",
      active: true,
    });

    console.log("Seed terminé :", { places: created.length, gardes: GARDE_NAMES.length, annonces: ANNOUNCEMENTS.length, adminPhone });
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
