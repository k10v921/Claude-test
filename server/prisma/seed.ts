import { prisma } from "../src/db";
import { syncRuleCatalog } from "../src/modules/rules/ruleService";
import { hashPassword } from "../src/modules/auth/authService";
import { runAuditForProperty } from "../src/modules/audit/auditEngine";

const DEMO_PASSWORD = "password123";

const DEMO_USERS = [
  { name: "Ava Administrator", email: "admin@wallspm.com", role: "ADMINISTRATOR" },
  { name: "Elena Executive", email: "executive@wallspm.com", role: "EXECUTIVE" },
  { name: "Pat Manager", email: "pm@wallspm.com", role: "PROPERTY_MANAGER" },
  { name: "Maya Marketing", email: "marketing@wallspm.com", role: "MARKETING" },
  { name: "Leo Leasing", email: "leasing@wallspm.com", role: "LEASING" },
  { name: "Riley ReadOnly", email: "viewer@wallspm.com", role: "READ_ONLY" },
];

const SAMPLE_PROPERTIES = [
  { name: "Cedar Ridge Apartments", address: "1200 Cedar Ridge Rd", city: "Seattle", state: "WA", zip: "98101", units: 84, neighborhood: "Capitol Hill" },
  { name: "Harbor View Flats", address: "45 Harborview Dr", city: "Seattle", state: "WA", zip: "98104", units: 62, neighborhood: "Belltown" },
  { name: "Maple Court Residences", address: "890 Maple Ct", city: "Bellevue", state: "WA", zip: "98004", units: 120, neighborhood: "Downtown" },
  { name: "The Willows", address: "310 Willow Ln", city: "Redmond", state: "WA", zip: "98052", units: 48, neighborhood: "Overlake" },
  { name: "Skyline Terrace", address: "77 Skyline Ave", city: "Tacoma", state: "WA", zip: "98402", units: 96, neighborhood: "Stadium District" },
  { name: "Lakeside Commons", address: "500 Lakeside Blvd", city: "Kirkland", state: "WA", zip: "98033", units: 70, neighborhood: "Juanita" },
  { name: "Union Station Lofts", address: "22 Union St", city: "Seattle", state: "WA", zip: "98101", units: 55, neighborhood: "Pioneer Square" },
  { name: "Riverbend Apartments", address: "610 Riverbend Way", city: "Renton", state: "WA", zip: "98057", units: 88, neighborhood: "Downtown" },
  { name: "Northgate Heights", address: "1450 Northgate Way", city: "Seattle", state: "WA", zip: "98125", units: 66, neighborhood: "Northgate" },
  { name: "Sunset Gardens", address: "300 Sunset Blvd", city: "Bellevue", state: "WA", zip: "98005", units: 40, neighborhood: "Wilburton" },
  { name: "Emerald Crossing", address: "915 Emerald St", city: "Everett", state: "WA", zip: "98201", units: 52, neighborhood: "Downtown" },
  { name: "Pinecrest Village", address: "233 Pinecrest Ave", city: "Federal Way", state: "WA", zip: "98003", units: 74, neighborhood: "West Campus" },
];

async function main() {
  console.log("Syncing rule catalog...");
  await syncRuleCatalog();

  console.log("Seeding users...");
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  for (const u of DEMO_USERS) {
    await prisma.user.upsert({
      where: { email: u.email },
      create: { ...u, passwordHash },
      update: { name: u.name, role: u.role },
    });
  }

  console.log("Seeding properties...");
  const propertyIds: string[] = [];
  for (const p of SAMPLE_PROPERTIES) {
    const property = await prisma.property.upsert({
      where: { externalId: `AF-${p.name.replace(/\s+/g, "-").toUpperCase()}` },
      create: {
        ...p,
        externalId: `AF-${p.name.replace(/\s+/g, "-").toUpperCase()}`,
        phone: randomPhone(p.name),
        website: `https://www.wallspm.com/${slug(p.name)}`,
        vacancyStatus: ["OCCUPIED", "VACANT", "PARTIALLY_VACANT"][p.name.length % 3],
      },
      update: {},
    });
    propertyIds.push(property.id);
  }

  console.log(`Running initial audits for ${propertyIds.length} properties...`);
  for (const id of propertyIds) {
    const result = await runAuditForProperty(id, "SYSTEM");
    console.log(`  audited ${id}: health=${result.healthScore} actionsCreated=${result.actionsCreated}`);
  }

  console.log("\nSeed complete.");
  console.log("Demo login credentials (all users share the same password):");
  console.log(`  password: ${DEMO_PASSWORD}`);
  for (const u of DEMO_USERS) console.log(`  ${u.role.padEnd(18)} ${u.email}`);
}

function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function randomPhone(seed: string): string {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 10000000000;
  const digits = h.toString().padStart(10, "5");
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
