import type { TaskRepository } from '../domain/TaskRepository'
import { isCalendarDate, isIsoUtcDateTime, isPriority, type Task } from '../domain/task'

const STORAGE_KEY = 'todo.tasks'

export class TaskStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'TaskStorageError'
  }
}

export class LocalStorageTaskRepository implements TaskRepository {
  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'>) {}

  load(): Task[] {
    let raw: string | null
    try {
      raw = this.storage.getItem(STORAGE_KEY)
    } catch (error) {
      throw new TaskStorageError('Nie można odczytać zadań z pamięci przeglądarki.', {
        cause: error,
      })
    }
    if (raw === null) return []

    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch (error) {
      throw new TaskStorageError('Zapisane zadania są uszkodzone. Dane nie zostały zmienione.', {
        cause: error,
      })
    }

    if (
      !isRecord(parsed) ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.tasks) ||
      parsed.tasks.length > 1000
    ) {
      throw new TaskStorageError('Zapisane zadania mają nieobsługiwany lub nieprawidłowy format.')
    }

    const tasks = parsed.tasks.map(parseTask)
    const ids = new Set(tasks.map((task) => task.id))
    if (ids.size !== tasks.length) {
      throw new TaskStorageError('Zapisane zadania zawierają powtarzające się identyfikatory.')
    }
    return tasks
  }

  save(tasks: Task[]): void {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, tasks }))
    } catch (error) {
      throw new TaskStorageError(
        'Nie udało się zapisać zadań. Sprawdź wolne miejsce w przeglądarce.',
        {
          cause: error,
        },
      )
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseTask(value: unknown): Task {
  if (!isRecord(value)) throw invalidTask()
  const expectedKeys = [
    'id',
    'title',
    'description',
    'completed',
    'priority',
    'dueDate',
    'createdAt',
    'updatedAt',
    'completedAt',
  ]
  if (expectedKeys.some((key) => !(key in value))) throw invalidTask()

  const dueDate = value.dueDate
  const completedAt = value.completedAt
  if (
    typeof value.id !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.id) ||
    typeof value.title !== 'string' ||
    value.title !== value.title.trim() ||
    value.title.length < 1 ||
    value.title.length > 150 ||
    typeof value.description !== 'string' ||
    value.description.length > 2000 ||
    typeof value.completed !== 'boolean' ||
    !isPriority(value.priority) ||
    (dueDate !== null && !isCalendarDate(dueDate)) ||
    !isIsoUtcDateTime(value.createdAt) ||
    !isIsoUtcDateTime(value.updatedAt) ||
    (completedAt !== null && !isIsoUtcDateTime(completedAt)) ||
    value.completed !== (completedAt !== null)
  ) {
    throw invalidTask()
  }

  return {
    id: value.id,
    title: value.title,
    description: value.description,
    completed: value.completed,
    priority: value.priority,
    dueDate,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    completedAt,
  }
}

function invalidTask(): TaskStorageError {
  return new TaskStorageError(
    'Zapisane zadania zawierają nieprawidłowe dane. Dane nie zostały zmienione.',
  )
}
