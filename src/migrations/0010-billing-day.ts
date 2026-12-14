import type { MigrationFn } from "umzug";
import { DataTypes, QueryInterface } from "sequelize";

/** Day of the month a fee period starts (1–28); 1 keeps calendar months. */
export const up: MigrationFn<QueryInterface> = async ({ context: qi }) => {
  await qi.addColumn("users", "billingDay", { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 });
};

export const down: MigrationFn<QueryInterface> = async ({ context: qi }) => {
  await qi.removeColumn("users", "billingDay");
};
