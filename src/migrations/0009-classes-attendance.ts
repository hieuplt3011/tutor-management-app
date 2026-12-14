import type { MigrationFn } from "umzug";
import { DataTypes, QueryInterface } from "sequelize";

/**
 * Classes with weekly slots, lessons, per-student attendance with the fee
 * charged, assessment criteria and scores, monthly fee slips, and the
 * teacher's bank and fee settings.
 */
export const up: MigrationFn<QueryInterface> = async ({ context: qi }) => {
  const ts = {
    createdAt: { type: DataTypes.DATE, allowNull: false },
    updatedAt: { type: DataTypes.DATE, allowNull: false },
  };
  const fk = (model: string, onDelete: "CASCADE" | "RESTRICT" | "SET NULL", allowNull = false) => ({
    type: DataTypes.INTEGER,
    allowNull,
    references: { model, key: "id" },
    onUpdate: "CASCADE",
    onDelete,
  });

  await qi.createTable("classes", {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    feePerLesson: { type: DataTypes.DECIMAL(15, 0), allowNull: false, defaultValue: 0 },
    color: { type: DataTypes.STRING, allowNull: true },
    createdBy: fk("users", "RESTRICT"),
    ...ts,
    deletedAt: { type: DataTypes.DATE, allowNull: true },
  });
  await qi.addIndex("classes", ["createdBy"]);

  await qi.createTable("class_schedules", {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    classId: fk("classes", "CASCADE"),
    dayOfWeek: { type: DataTypes.INTEGER, allowNull: false },
    startTime: { type: DataTypes.STRING(5), allowNull: false },
    endTime: { type: DataTypes.STRING(5), allowNull: false },
    ...ts,
  });
  await qi.addIndex("class_schedules", ["classId"]);

  await qi.createTable("lessons", {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    classId: fk("classes", "RESTRICT"),
    date: { type: DataTypes.DATEONLY, allowNull: false },
    startTime: { type: DataTypes.STRING(5), allowNull: false },
    endTime: { type: DataTypes.STRING(5), allowNull: false },
    status: {
      type: DataTypes.ENUM("scheduled", "extra", "cancelled"),
      allowNull: false,
      defaultValue: "scheduled",
    },
    note: { type: DataTypes.TEXT, allowNull: true },
    ...ts,
  });
  await qi.addIndex("lessons", ["classId", "date", "startTime"], { unique: true });
  await qi.addIndex("lessons", ["date"]);

  await qi.createTable("attendances", {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    lessonId: fk("lessons", "CASCADE"),
    studentId: fk("students", "RESTRICT"),
    status: { type: DataTypes.ENUM("present", "excused", "unexcused"), allowNull: false },
    fee: { type: DataTypes.DECIMAL(15, 0), allowNull: false, defaultValue: 0 },
    note: { type: DataTypes.TEXT, allowNull: true },
    comment: { type: DataTypes.TEXT, allowNull: true },
    ...ts,
  });
  await qi.addIndex("attendances", ["lessonId", "studentId"], { unique: true });
  await qi.addIndex("attendances", ["studentId"]);

  await qi.createTable("criteria", {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    classId: fk("classes", "CASCADE", true),
    name: { type: DataTypes.STRING, allowNull: false },
    kind: { type: DataTypes.ENUM("score", "yesno"), allowNull: false, defaultValue: "score" },
    minScore: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    maxScore: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdBy: fk("users", "RESTRICT"),
    ...ts,
  });
  await qi.addIndex("criteria", ["createdBy"]);

  await qi.createTable("lesson_scores", {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    attendanceId: fk("attendances", "CASCADE"),
    criterionId: fk("criteria", "CASCADE"),
    value: { type: DataTypes.INTEGER, allowNull: false },
    ...ts,
  });
  await qi.addIndex("lesson_scores", ["attendanceId", "criterionId"], { unique: true });

  await qi.createTable("monthly_slips", {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    studentId: fk("students", "RESTRICT"),
    month: { type: DataTypes.STRING(7), allowNull: false },
    comment: { type: DataTypes.TEXT, allowNull: true },
    note: { type: DataTypes.TEXT, allowNull: true },
    paidAt: { type: DataTypes.DATE, allowNull: true },
    ...ts,
  });
  await qi.addIndex("monthly_slips", ["studentId", "month"], { unique: true });

  await qi.addColumn("students", "classId", fk("classes", "SET NULL", true));
  await qi.addColumn("students", "feePerLesson", { type: DataTypes.DECIMAL(15, 0), allowNull: true });

  await qi.addColumn("users", "bankBin", { type: DataTypes.STRING(10), allowNull: true });
  await qi.addColumn("users", "bankAccount", { type: DataTypes.STRING(40), allowNull: true });
  await qi.addColumn("users", "bankHolder", { type: DataTypes.STRING, allowNull: true });
  await qi.addColumn("users", "defaultFee", { type: DataTypes.DECIMAL(15, 0), allowNull: false, defaultValue: 0 });
  await qi.addColumn("users", "chargeUnexcused", { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false });
  await qi.addColumn("users", "slipTitle", { type: DataTypes.STRING, allowNull: true });
};

export const down: MigrationFn<QueryInterface> = async ({ context: qi }) => {
  for (const col of ["slipTitle", "chargeUnexcused", "defaultFee", "bankHolder", "bankAccount", "bankBin"]) {
    await qi.removeColumn("users", col);
  }
  await qi.removeColumn("students", "feePerLesson");
  await qi.removeColumn("students", "classId");
  await qi.dropTable("monthly_slips");
  await qi.dropTable("lesson_scores");
  await qi.dropTable("criteria");
  await qi.dropTable("attendances");
  await qi.dropTable("lessons");
  await qi.dropTable("class_schedules");
  await qi.dropTable("classes");
  await qi.sequelize.query('DROP TYPE IF EXISTS "enum_criteria_kind"');
  await qi.sequelize.query('DROP TYPE IF EXISTS "enum_attendances_status"');
  await qi.sequelize.query('DROP TYPE IF EXISTS "enum_lessons_status"');
};
