import {
  Model, DataTypes, InferAttributes, InferCreationAttributes,
  CreationOptional, ForeignKey, Sequelize,
} from "sequelize";
import type { Student } from "./Student";

/**
 * What the teacher adds to a student's month: comment, note and paid status.
 * Lesson count and total are always computed from attendance, never stored.
 */
export class MonthlySlip extends Model<
  InferAttributes<MonthlySlip>,
  InferCreationAttributes<MonthlySlip>
> {
  declare id: CreationOptional<number>;
  declare studentId: ForeignKey<Student["id"]>;
  declare month: string; // YYYY-MM
  declare comment: string | null;
  declare note: string | null;
  declare paidAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initMonthlySlip(sequelize: Sequelize) {
  MonthlySlip.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      studentId: { type: DataTypes.INTEGER, allowNull: false },
      month: { type: DataTypes.STRING(7), allowNull: false },
      comment: { type: DataTypes.TEXT, allowNull: true },
      note: { type: DataTypes.TEXT, allowNull: true },
      paidAt: { type: DataTypes.DATE, allowNull: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "monthly_slips" }
  );
}
