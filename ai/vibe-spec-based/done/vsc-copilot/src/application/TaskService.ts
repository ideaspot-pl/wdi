import {
  isOverdue,
  normalizeTaskInput,
  type Priority,
  type Task,
  type TaskInput,
} from '../domain/task'
import type { TaskRepository } from '../domain/TaskRepository'

export type StatusFilter = 'all' | 'active' | 'completed'
export type DueFilter = 'all' | 'today' | 'overdue' | 'no-date'
export type SortOrder = 'created-desc' | 'created-asc' | 'priority-desc' | 'due-asc' | 'title-asc'

export interface TaskFilters {
  query: string
  status: StatusFilter
  priority: Priority | 'all'
  due: DueFilter
  sort: SortOrder
}

export interface TaskCounts {
  all: number
  active: number
  completed: number
}

export class TaskLimitError extends Error {
  constructor() {
    super('Możesz przechowywać maksymalnie 1000 zadań.')
    this.name = 'TaskLimitError'
  }
}

export class TaskService {
  private tasks: Task[] = []

  constructor(
    private readonly repository: TaskRepository,
    private readonly createId: () => string = () => crypto.randomUUID(),
    private readonly now: () => Date = () => new Date(),
  ) {}

  load(): Task[] {
    this.tasks = this.repository.load()
    return this.getTasks()
  }

  getTasks(): Task[] {
    return this.tasks.map((task) => ({ ...task }))
  }

  add(input: TaskInput): Task[] {
    if (this.tasks.length >= 1000) throw new TaskLimitError()
    const normalized = normalizeTaskInput(input)
    const timestamp = this.now().toISOString()
    const task: Task = {
      id: this.createId(),
      ...normalized,
      completed: false,
      createdAt: timestamp,
      updatedAt: timestamp,
      completedAt: null,
    }
    return this.commit([...this.tasks, task])
  }

  update(id: string, input: TaskInput): Task[] {
    const normalized = normalizeTaskInput(input)
    const existing = this.findTask(id)
    const updated: Task = { ...existing, ...normalized, updatedAt: this.now().toISOString() }
    return this.commit(this.tasks.map((task) => (task.id === id ? updated : task)))
  }

  delete(id: string): Task[] {
    this.findTask(id)
    return this.commit(this.tasks.filter((task) => task.id !== id))
  }

  toggle(id: string): Task[] {
    const existing = this.findTask(id)
    const timestamp = this.now().toISOString()
    const completed = !existing.completed
    const updated: Task = {
      ...existing,
      completed,
      updatedAt: timestamp,
      completedAt: completed ? timestamp : null,
    }
    return this.commit(this.tasks.map((task) => (task.id === id ? updated : task)))
  }

  counts(): TaskCounts {
    const completed = this.tasks.filter((task) => task.completed).length
    return { all: this.tasks.length, active: this.tasks.length - completed, completed }
  }

  filterAndSort(filters: TaskFilters, today: string): Task[] {
    const query = filters.query.trim().toLocaleLowerCase('pl-PL')
    const priorityOrder: Record<Priority, number> = { high: 0, medium: 1, low: 2 }
    const tasks = this.tasks.filter((task) => {
      const matchesQuery =
        !query ||
        task.title.toLocaleLowerCase('pl-PL').includes(query) ||
        task.description.toLocaleLowerCase('pl-PL').includes(query)
      const matchesStatus =
        filters.status === 'all' ||
        (filters.status === 'active' && !task.completed) ||
        (filters.status === 'completed' && task.completed)
      const matchesPriority = filters.priority === 'all' || filters.priority === task.priority
      const matchesDue =
        filters.due === 'all' ||
        (filters.due === 'today' && task.dueDate === today) ||
        (filters.due === 'overdue' && isOverdue(task, today)) ||
        (filters.due === 'no-date' && task.dueDate === null)
      return matchesQuery && matchesStatus && matchesPriority && matchesDue
    })

    return tasks.sort((a, b) => {
      let result: number
      switch (filters.sort) {
        case 'created-asc':
          result = compareText(a.createdAt, b.createdAt)
          break
        case 'priority-desc':
          result = priorityOrder[a.priority] - priorityOrder[b.priority]
          break
        case 'due-asc':
          result =
            a.dueDate === null
              ? b.dueDate === null
                ? 0
                : 1
              : b.dueDate === null
                ? -1
                : compareText(a.dueDate, b.dueDate)
          break
        case 'title-asc':
          result = a.title.localeCompare(b.title, 'pl-PL')
          break
        default:
          result = compareText(b.createdAt, a.createdAt)
      }
      return result || compareText(a.id, b.id)
    })
  }

  private findTask(id: string): Task {
    const task = this.tasks.find((candidate) => candidate.id === id)
    if (!task) throw new Error('Nie znaleziono zadania.')
    return task
  }

  private commit(tasks: Task[]): Task[] {
    this.repository.save(tasks)
    this.tasks = tasks
    return this.getTasks()
  }
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0
}
