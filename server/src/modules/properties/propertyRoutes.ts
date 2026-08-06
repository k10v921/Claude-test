import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { requireAuth, requireRole } from "../../middleware/auth";

export const propertyRouter = Router();
propertyRouter.use(requireAuth);

const createPropertySchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  zip: z.string().min(1),
  neighborhood: z.string().optional(),
  propertyType: z.string().optional(),
  units: z.number().int().positive().optional(),
  vacancyStatus: z.enum(["OCCUPIED", "VACANT", "PARTIALLY_VACANT", "UNKNOWN"]).optional(),
  ownerName: z.string().optional(),
  website: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  externalId: z.string().optional(),
});

// Search & filter: GET /properties?search=&city=&state=&status=&vacancy=&minHealth=&maxHealth=
propertyRouter.get("/", async (req, res) => {
  const { search, city, state, vacancy, propertyType } = req.query as Record<string, string | undefined>;

  const properties = await prisma.property.findMany({
    where: {
      active: true,
      ...(city ? { city: { contains: city } } : {}),
      ...(state ? { state: { contains: state } } : {}),
      ...(vacancy ? { vacancyStatus: vacancy as any } : {}),
      ...(propertyType ? { propertyType: { contains: propertyType } } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { address: { contains: search } },
              { city: { contains: search } },
            ],
          }
        : {}),
    },
    orderBy: { name: "asc" },
  });

  const withHealth = await Promise.all(
    properties.map(async (p) => {
      const snap = await prisma.healthScoreSnapshot.findFirst({
        where: { propertyId: p.id },
        orderBy: { createdAt: "desc" },
      });
      return { ...p, healthScore: snap?.overallScore ?? null };
    })
  );

  res.json(withHealth);
});

propertyRouter.get("/:id", async (req, res) => {
  const property = await prisma.property.findUniqueOrThrow({ where: { id: req.params.id } });
  res.json(property);
});

propertyRouter.post("/", requireRole("ADMINISTRATOR"), async (req, res) => {
  const data = createPropertySchema.parse(req.body);
  const property = await prisma.property.create({ data });
  res.status(201).json(property);
});

propertyRouter.put("/:id", requireRole("ADMINISTRATOR"), async (req, res) => {
  const data = createPropertySchema.partial().parse(req.body);
  const property = await prisma.property.update({ where: { id: req.params.id }, data });
  res.json(property);
});

propertyRouter.delete("/:id", requireRole("ADMINISTRATOR"), async (req, res) => {
  await prisma.property.update({ where: { id: req.params.id }, data: { active: false } });
  res.status(204).send();
});
