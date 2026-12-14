import {
  Model, DataTypes, InferAttributes, InferCreationAttributes,
  CreationOptional, ForeignKey, NonAttribute, Sequelize,
} from "sequelize";
import type { ClassGroup } from "./ClassGroup";
import type { Attendance } from "./Attendance";

/**
 * A stored lesson. Lessons produced by a class's weekly slots are only stored
 * once attendance is taken or they are cancelled; see src/lib/lessons.ts.
 */
export class Lesson extends Model<
  InferAttributes<Lesson>,
  InferCreationAttributes<Lesson>
> {
  declare id: CreationOptional<number>;
  declare classId: ForeignKey<ClassGroup["id"]>;
  declare date: string; // DATEONLY
  declare startTime: string;
  declare endTime: string;
  declare status: CreationOptional<"scheduled" | "extra" | "cancelled">;
  declare note: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare class?: NonAttribute<ClassGroup>;
  declare attendances?: NonAttribute<Attendance[]>;
}

export function initLesson(sequelize: Sequelize) {
  Lesson.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      classId: { type: DataTypes.INTEGER, allowNull: false },
      date: { type: DataTypes.DATEONLY, allowNull: false },
      startTime: { type: DataTypes.STRING(5), allowNull: false },
      endTime: { type: DataTypes.STRING(5), allowNull: false },
      status: {
        type: DataTypes.ENUM("scheduled", "extra", "cancelled"),
        allowNull: false,
        defaultValue: "scheduled",
      },
      note: { type: DataTypes.TEXT, allowNull: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "lessons" }
  );
}
