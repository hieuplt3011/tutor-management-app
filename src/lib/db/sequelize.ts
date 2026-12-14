import pg from "pg";
import { Sequelize } from "sequelize";

const g = globalThis as any;

export const sequelize: Sequelize =
  g.__seq ??
  new Sequelize(process.env.DATABASE_URL ?? "postgresql://localhost/placeholder", {
    dialect: "postgres",
    // Pass the driver explicitly: Sequelize require()s "pg" dynamically, which
    // serverless bundlers (Vercel) don't trace, so the driver is left out.
    dialectModule: pg,
    logging: false,
    pool: { max: 5, min: 0, idle: 10_000 },
  });

if (process.env.NODE_ENV !== "production") g.__seq = sequelize;
