export type Priority = 'low' | 'medium' | 'high'

export interface Task {
  id: string
  title: string
  description: string
  completed: boolean
  priority: Priority
  dueDate: string | null
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export interface TaskInput {
  title: string
  description?: string
  priority?: Priority
  dueDate?: string | null
}

export type TaskValidationErrors = Partial<
  Record<'title' | 'description' | 'priority' | 'dueDate', string>
>

export function isPriority(value: unknown): value is Priority {
  return value === 'low' || value === 'medium' || value === 'high'
}

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  if (year < 1) return false
  const date = new Date(0)
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCFullYear(year, month - 1, day)
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  )
}

export function isIsoUtcDateTime(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && date.toISOString() === value && value.endsWith('Z')
}

export function validateTaskInput(input: TaskInput): TaskValidationErrors {
  const errors: TaskValidationErrors = {}
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  const description = input.description ?? ''

  if (!title) errors.title = 'Podaj tytuł zadania.'
  else if (title.length > 150) errors.title = 'Tytuł może mieć maksymalnie 150 znaków.'

  if (typeof description !== 'string') errors.description = 'Opis musi być tekstem.'
  else if (description.length > 2000) errors.description = 'Opis może mieć maksymalnie 2000 znaków.'

  if (input.priority !== undefined && !isPriority(input.priority)) {
    errors.priority = 'Wybierz prawidłowy priorytet.'
  }
  if (
    input.dueDate !== undefined &&
    input.dueDate !== null &&
    input.dueDate !== '' &&
    !isCalendarDate(input.dueDate)
  ) {
    errors.dueDate = 'Podaj prawidłową datę.'
  }

  return errors
}

export function normalizeTaskInput(input: TaskInput): Required<TaskInput> {
  const errors = validateTaskInput(input)
  if (Object.keys(errors).length > 0) {
    throw new TaskInputError(errors)
  }
  return {
    title: input.title.trim(),
    description: input.description ?? '',
    priority: input.priority ?? 'medium',
    dueDate: input.dueDate || null,
  }
}

export class TaskInputError extends Error {
  constructor(public readonly errors: TaskValidationErrors) {
    super('Dane zadania są nieprawidłowe.')
    this.name = 'TaskInputError'
  }
}

export function isOverdue(task: Task, today = localCalendarDate()): boolean {
  return !task.completed && task.dueDate !== null && task.dueDate < today
}

export function localCalendarDate(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
