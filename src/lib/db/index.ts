import { sequelize } from "./sequelize";
import { User, initUser } from "./models/User";
import { Student, initStudent } from "./models/Student";
import { StudentSchedule, initStudentSchedule } from "./models/StudentSchedule";
import { Bill, initBill } from "./models/Bill";
import { BillSession, initBillSession } from "./models/BillSession";
import { ClassGroup, initClassGroup } from "./models/ClassGroup";
import { ClassSchedule, initClassSchedule } from "./models/ClassSchedule";
import { Lesson, initLesson } from "./models/Lesson";
import { Attendance, initAttendance } from "./models/Attendance";
import { Criterion, initCriterion } from "./models/Criterion";
import { LessonScore, initLessonScore } from "./models/LessonScore";
import { MonthlySlip, initMonthlySlip } from "./models/MonthlySlip";

// Guard per class instance, not per global flag.
// Next.js can produce multiple webpack chunks each with a fresh class but the
// same globalThis, so a boolean flag would prevent initialization of the new
// class while the old one lives in a different chunk.
if (!(User as any).sequelize) {
  initUser(sequelize);
  initStudent(sequelize);
  initStudentSchedule(sequelize);
  initBill(sequelize);
  initBillSession(sequelize);
  initClassGroup(sequelize);
  initClassSchedule(sequelize);
  initLesson(sequelize);
  initAttendance(sequelize);
  initCriterion(sequelize);
  initLessonScore(sequelize);
  initMonthlySlip(sequelize);

  // Associations — wrapped to tolerate duplicate calls across HMR reloads
  try {
    User.hasMany(Student, { foreignKey: "createdBy", as: "students" });
    Student.belongsTo(User, { foreignKey: "createdBy", as: "creator" });

    Student.hasMany(StudentSchedule, { foreignKey: "studentId", as: "schedules" });
    StudentSchedule.belongsTo(Student, { foreignKey: "studentId", as: "student" });

    Student.hasMany(Bill, { foreignKey: "studentId", as: "bills" });
    Bill.belongsTo(Student, { foreignKey: "studentId", as: "student" });
    Bill.belongsTo(User, { foreignKey: "createdBy", as: "creator" });

    Bill.hasMany(BillSession, { foreignKey: "billId", as: "sessions" });
    BillSession.belongsTo(Bill, { foreignKey: "billId", as: "bill" });

    ClassGroup.hasMany(ClassSchedule, { foreignKey: "classId", as: "schedules" });
    ClassSchedule.belongsTo(ClassGroup, { foreignKey: "classId", as: "class" });
    ClassGroup.hasMany(Student, { foreignKey: "classId", as: "students" });
    Student.belongsTo(ClassGroup, { foreignKey: "classId", as: "class" });

    ClassGroup.hasMany(Lesson, { foreignKey: "classId", as: "lessons" });
    Lesson.belongsTo(ClassGroup, { foreignKey: "classId", as: "class" });

    Lesson.hasMany(Attendance, { foreignKey: "lessonId", as: "attendances" });
    Attendance.belongsTo(Lesson, { foreignKey: "lessonId", as: "lesson" });
    Student.hasMany(Attendance, { foreignKey: "studentId", as: "attendances" });
    Attendance.belongsTo(Student, { foreignKey: "studentId", as: "student" });

    Attendance.hasMany(LessonScore, { foreignKey: "attendanceId", as: "scores" });
    LessonScore.belongsTo(Attendance, { foreignKey: "attendanceId", as: "attendance" });
    LessonScore.belongsTo(Criterion, { foreignKey: "criterionId", as: "criterion" });

    Student.hasMany(MonthlySlip, { foreignKey: "studentId", as: "slips" });
    MonthlySlip.belongsTo(Student, { foreignKey: "studentId", as: "student" });
  } catch {
    // already associated (HMR reload) — safe to ignore
  }
}

export {
  sequelize, User, Student, StudentSchedule, Bill, BillSession,
  ClassGroup, ClassSchedule, Lesson, Attendance, Criterion, LessonScore, MonthlySlip,
};
