import {
  Model, DataTypes, InferAttributes, InferCreationAttributes,
  CreationOptional, ForeignKey, NonAttribute, Sequelize,
} from "sequelize";
import type { Lesson } from "./Lesson";
import type { Student } from "./Student";
import type { LessonScore } from "./LessonScore";

/** One student in one lesson: attendance, the price of that lesson, and the day's comment. */
export class Attendance extends Model<
  InferAttributes<Attendance>,
  InferCreationAttributes<Attendance>
> {
  declare id: CreationOptional<number>;
  declare lessonId: ForeignKey<Lesson["id"]>;
  declare studentId: ForeignKey<Student["id"]>;
  declare status: "present" | "excused" | "unexcused";
  /** Copied from the student's fee when first marked, so later price changes don't rewrite history. */
  declare fee: number | string;
  declare note: string | null;
  declare comment: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare lesson?: NonAttribute<Lesson>;
  declare student?: NonAttribute<Student>;
  declare scores?: NonAttribute<LessonScore[]>;
}

export function initAttendance(sequelize: Sequelize) {
  Attendance.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      lessonId: { type: DataTypes.INTEGER, allowNull: false },
      studentId: { type: DataTypes.INTEGER, allowNull: false },
      status: { type: DataTypes.ENUM("present", "excused", "unexcused"), allowNull: false },
      fee: { type: DataTypes.DECIMAL(15, 0), allowNull: false, defaultValue: 0 },
      note: { type: DataTypes.TEXT, allowNull: true },
      comment: { type: DataTypes.TEXT, allowNull: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "attendances" }
  );
}
