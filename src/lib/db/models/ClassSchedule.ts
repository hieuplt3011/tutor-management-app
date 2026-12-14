import {
  Model, DataTypes, InferAttributes, InferCreationAttributes,
  CreationOptional, ForeignKey, Sequelize,
} from "sequelize";
import type { ClassGroup } from "./ClassGroup";

export class ClassSchedule extends Model<
  InferAttributes<ClassSchedule>,
  InferCreationAttributes<ClassSchedule>
> {
  declare id: CreationOptional<number>;
  declare classId: ForeignKey<ClassGroup["id"]>;
  declare dayOfWeek: number; // 0=Sun … 6=Sat
  declare startTime: string; // HH:mm
  declare endTime: string;   // HH:mm
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initClassSchedule(sequelize: Sequelize) {
  ClassSchedule.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      classId: { type: DataTypes.INTEGER, allowNull: false },
      dayOfWeek: { type: DataTypes.INTEGER, allowNull: false },
      startTime: { type: DataTypes.STRING(5), allowNull: false },
      endTime: { type: DataTypes.STRING(5), allowNull: false },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "class_schedules" }
  );
}
