import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { keys } from '@/lib/query-keys'
import { api } from '@/lib/api-client'
import type { AttendanceStatus } from '@/lib/fees'
import type { LessonStatus } from '@/lib/lessons'

// ── Types ────────────────────────────────────────────────────────────────

export interface Slot {
  dayOfWeek: number
  startTime: string
  endTime: string
}

export interface ClassItem {
  id: number
  name: string
  feePerLesson: string | number
  color: string | null
  schedules: Array<Slot & { id: number }>
  students: Array<{ id: number; name: string }>
}

export interface ClassInput {
  name: string
  feePerLesson: number
  color: string | null
  schedules: Slot[]
}

export interface CriterionItem {
  id: number
  classId: number | null
  name: string
  kind: 'score' | 'yesno'
  minScore: number
  maxScore: number
  sortOrder: number
  active: boolean
}

export type CriterionInput = Omit<CriterionItem, 'id'>

export interface ClassRef {
  id: number
  name: string
  color: string | null
  feePerLesson: number
  deleted: boolean
}

export interface LessonItem {
  id: number | null
  classId: number
  date: string
  startTime: string
  endTime: string
  status: LessonStatus
  note: string | null
  fromSlot: boolean
  class: ClassRef
  marked: { present: number; absent: number }
}

export interface LessonRef {
  classId: number
  date: string
  startTime: string
  endTime: string
}

export interface ScoreValue {
  criterionId: number
  value: number | null
}

export interface AttendanceMark {
  status: AttendanceStatus
  fee: number
  note: string | null
  comment: string | null
  scores: Array<{ criterionId: number; value: number }>
}

export interface AttendanceLesson extends Omit<LessonItem, 'marked'> {
  criteria: Array<Pick<CriterionItem, 'id' | 'name' | 'kind' | 'minScore' | 'maxScore'>>
  students: Array<{ id: number; name: string; deleted: boolean; attendance: AttendanceMark | null }>
}

export interface AttendanceEntry {
  studentId: number
  status: AttendanceStatus | null
  note?: string | null
  comment?: string | null
  scores?: ScoreValue[]
}

export interface DashboardRow {
  id: number
  name: string
  deleted: boolean
  classId: number | null
  className: string | null
  classColor: string | null
  todayStatus: AttendanceStatus | null
  lessons: number
  feePerLesson: number
  total: number
  paid: boolean
}

export interface DashboardData {
  month: string
  from: string
  to: string
  billingDay: number
  today: string
  tiles: { students: number; year: number; month: number; today: number; unpaid: number; unpaidCount: number }
  classes: Array<{ id: number; name: string; color: string | null }>
  rows: DashboardRow[]
}

export interface SlipData {
  month: string
  /** First and last day of the fee period (YYYY-MM-DD). */
  from: string
  to: string
  student: { id: number; name: string; deleted: boolean }
  className: string | null
  lessons: number
  total: number
  feePerLesson: number
  mixedFees: boolean
  dates: string[]
  absences: Array<{ date: string; status: AttendanceStatus; charged: boolean }>
  comment: string | null
  note: string | null
  paidAt: string | null
  progress: string[]
  teacher: {
    title: string | null
    bankBin: string | null
    bankName: string
    bankAccount: string | null
    bankHolder: string | null
  }
}

export interface ProgressData {
  student: { id: number; name: string; deleted: boolean }
  criteria: Array<
    Pick<CriterionItem, 'id' | 'name' | 'kind' | 'minScore' | 'maxScore'> & {
      monthly: Array<{ month: string; value: number; count: number }>
    }
  >
  lessons: Array<{
    date: string
    className: string | null
    status: AttendanceStatus
    note: string | null
    comment: string | null
    scores: Array<{ criterionId: number; value: number }>
  }>
}

export interface BillingSettings {
  name: string | null
  slipTitle: string | null
  bankBin: string | null
  bankAccount: string | null
  bankHolder: string | null
  defaultFee: number
  chargeUnexcused: boolean
  billingDay: number
}

// ── Invalidation ─────────────────────────────────────────────────────────

/** Attendance, lessons and fees feed each other, so refresh them together. */
function invalidateClassroom(qc: QueryClient) {
  for (const key of ['classes', 'criteria', 'lessons', 'attendance', 'dashboard', 'slips', 'progress', 'students']) {
    qc.invalidateQueries({ queryKey: [key], exact: false })
  }
}

// ── Classes ──────────────────────────────────────────────────────────────

export function useClasses() {
  return useQuery({ queryKey: keys.classes.all(), queryFn: () => api<ClassItem[]>('/api/classes') })
}

export function useSaveClass() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: ClassInput }) =>
      id
        ? api<ClassItem>(`/api/classes/${id}`, { method: 'PUT', body: input })
        : api<ClassItem>('/api/classes', { method: 'POST', body: input }),
    onSuccess: () => invalidateClassroom(qc),
  })
}

export function useDeleteClass() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api(`/api/classes/${id}`, { method: 'DELETE' }),
    onSuccess: () => invalidateClassroom(qc),
  })
}

// ── Criteria ─────────────────────────────────────────────────────────────

export function useCriteria() {
  return useQuery({ queryKey: keys.criteria.all(), queryFn: () => api<CriterionItem[]>('/api/criteria') })
}

export function useSaveCriterion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: CriterionInput }) =>
      id
        ? api<CriterionItem>(`/api/criteria/${id}`, { method: 'PUT', body: input })
        : api<CriterionItem>('/api/criteria', { method: 'POST', body: input }),
    onSuccess: () => invalidateClassroom(qc),
  })
}

export function useDeleteCriterion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) =>
      api<{ ok: true; archived: boolean }>(`/api/criteria/${id}`, { method: 'DELETE' }),
    onSuccess: () => invalidateClassroom(qc),
  })
}

// ── Lessons and attendance ───────────────────────────────────────────────

export function useLessons(from: string, to: string) {
  return useQuery({
    queryKey: keys.lessons.range(from, to),
    queryFn: () => api<LessonItem[]>(`/api/lessons?from=${from}&to=${to}`),
  })
}

export function useUpsertLesson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: LessonRef & { status: LessonStatus; note?: string | null }) =>
      api('/api/lessons', { method: 'POST', body: input }),
    onSuccess: () => invalidateClassroom(qc),
  })
}

export function useDeleteLesson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api(`/api/lessons/${id}`, { method: 'DELETE' }),
    onSuccess: () => invalidateClassroom(qc),
  })
}

export function useAttendanceDay(date: string) {
  return useQuery({
    queryKey: keys.attendance.day(date),
    queryFn: () => api<AttendanceLesson[]>(`/api/attendance?date=${date}`),
  })
}

export function useSaveAttendance() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { lesson: LessonRef; entries: AttendanceEntry[] }) =>
      api<{ ok: true; lessonId: number }>('/api/attendance', { method: 'PUT', body: input }),
    onSuccess: () => invalidateClassroom(qc),
  })
}

// ── Fees ─────────────────────────────────────────────────────────────────

export function useDashboard(month: string) {
  return useQuery({
    queryKey: keys.dashboard.month(month),
    queryFn: () => api<DashboardData>(`/api/dashboard?month=${month}`),
  })
}

export function useSlip(studentId: number | null, month: string) {
  return useQuery({
    queryKey: keys.slips.detail(studentId ?? 0, month),
    enabled: !!studentId,
    queryFn: () => api<SlipData>(`/api/slips?studentId=${studentId}&month=${month}`),
  })
}

export function useSaveSlip() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { studentId: number; month: string; comment?: string | null; note?: string | null; paid?: boolean }) =>
      api('/api/slips', { method: 'PUT', body: input }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['slips'], exact: false })
      qc.invalidateQueries({ queryKey: ['dashboard'], exact: false })
    },
  })
}

export function useProgress(studentId: number) {
  return useQuery({
    queryKey: keys.progress.student(studentId),
    queryFn: () => api<ProgressData>(`/api/students/${studentId}/progress`),
  })
}

// ── Settings ─────────────────────────────────────────────────────────────

export function useBillingSettings() {
  return useQuery({
    queryKey: keys.settings.billing(),
    queryFn: () => api<BillingSettings>('/api/settings/billing'),
  })
}

export function useSaveBillingSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Omit<BillingSettings, 'name'>) =>
      api<BillingSettings>('/api/settings/billing', { method: 'PUT', body: input }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.settings.billing() })
      invalidateClassroom(qc)
    },
  })
}
