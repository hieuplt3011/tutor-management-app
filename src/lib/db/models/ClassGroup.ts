import {
  Model, DataTypes, InferAttributes, InferCreationAttributes,
  CreationOptional, ForeignKey, NonAttribute, Sequelize,
} from "sequelize";
import type { User } from "./User";
import type { ClassSchedule } from "./ClassSchedule";

/** A class (lớp), e.g. "IELTS Intensive". Named ClassGroup because `Class` reads badly in TS. */
export class ClassGroup extends Model<
  InferAttributes<ClassGroup>,
  InferCreationAttributes<ClassGroup>
> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare feePerLesson: CreationOptional<number | string>;
  declare color: string | null;
  declare createdBy: ForeignKey<User["id"]>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
  declare schedules?: NonAttribute<ClassSchedule[]>;
}

export function initClassGroup(sequelize: Sequelize) {
  ClassGroup.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      name: { type: DataTypes.STRING, allowNull: false },
      feePerLesson: { type: DataTypes.DECIMAL(15, 0), allowNull: false, defaultValue: 0 },
      color: { type: DataTypes.STRING, allowNull: true },
      createdBy: { type: DataTypes.INTEGER, allowNull: false },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
      deletedAt: { type: DataTypes.DATE, allowNull: true },
    },
    { sequelize, tableName: "classes" }
  );
}
