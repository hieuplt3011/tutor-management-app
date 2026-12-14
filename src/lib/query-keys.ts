export const keys = {
  students: {
    all:    ()           => ['students'] as const,
    list:   (q = '', deleted = false) => ['students', 'list', q, deleted] as const,
    detail: (id: number) => ['students', id] as const,
  },
  bills: {
    detail: (id: number) => ['bills', id] as const,
  },
  calendar: {
    week: (weekStart: string) => ['calendar', weekStart] as const,
    fixed: () => ['calendar', 'fixed'] as const,
  },
  classes: {
    all: () => ['classes'] as const,
  },
  criteria: {
    all: () => ['criteria'] as const,
  },
  lessons: {
    range: (from: string, to: string) => ['lessons', from, to] as const,
  },
  attendance: {
    day: (date: string) => ['attendance', date] as const,
  },
  dashboard: {
    month: (month: string) => ['dashboard', month] as const,
  },
  slips: {
    detail: (studentId: number, month: string) => ['slips', studentId, month] as const,
  },
  progress: {
    student: (id: number) => ['progress', id] as const,
  },
  settings: {
    billing: () => ['settings', 'billing'] as const,
  },
  report: {
    month: (month: string) => ['report', 'month', month] as const,
    all: () => ['report', 'all'] as const,
  },
} as const
