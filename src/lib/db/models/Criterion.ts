import {
  Model, DataTypes, InferAttributes, InferCreationAttributes,
  CreationOptional, ForeignKey, Sequelize,
} from "sequelize";
import type { ClassGroup } from "./ClassGroup";
import type { User } from "./User";

/** A teacher-defined assessment criterion, for one class or (classId null) every class. */
export class Criterion extends Model<
  InferAttributes<Criterion>,
  InferCreationAttributes<Criterion>
> {
  declare id: CreationOptional<number>;
  declare classId: ForeignKey<ClassGroup["id"]> | null;
  declare name: string;
  declare kind: "score" | "yesno";
  declare minScore: CreationOptional<number>;
  declare maxScore: CreationOptional<number>;
  declare sortOrder: CreationOptional<number>;
  declare active: CreationOptional<boolean>;
  declare createdBy: ForeignKey<User["id"]>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initCriterion(sequelize: Sequelize) {
  Criterion.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      classId: { type: DataTypes.INTEGER, allowNull: true },
      name: { type: DataTypes.STRING, allowNull: false },
      kind: { type: DataTypes.ENUM("score", "yesno"), allowNull: false, defaultValue: "score" },
      minScore: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      maxScore: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
      sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdBy: { type: DataTypes.INTEGER, allowNull: false },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "criteria" }
  );
}
