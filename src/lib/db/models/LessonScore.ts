import {
  Model, DataTypes, InferAttributes, InferCreationAttributes,
  CreationOptional, ForeignKey, Sequelize,
} from "sequelize";
import type { Attendance } from "./Attendance";
import type { Criterion } from "./Criterion";

/** A score on one criterion for one student in one lesson (yes/no is stored as 1/0). */
export class LessonScore extends Model<
  InferAttributes<LessonScore>,
  InferCreationAttributes<LessonScore>
> {
  declare id: CreationOptional<number>;
  declare attendanceId: ForeignKey<Attendance["id"]>;
  declare criterionId: ForeignKey<Criterion["id"]>;
  declare value: number;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initLessonScore(sequelize: Sequelize) {
  LessonScore.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      attendanceId: { type: DataTypes.INTEGER, allowNull: false },
      criterionId: { type: DataTypes.INTEGER, allowNull: false },
      value: { type: DataTypes.INTEGER, allowNull: false },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "lesson_scores" }
  );
}
