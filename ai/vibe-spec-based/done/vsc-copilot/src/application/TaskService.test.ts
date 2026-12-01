import { describe, expect, it, vi } from 'vitest'
import { TaskLimitError, TaskService, type TaskFilters } from './TaskService'
import type { TaskRepository } from '../domain/TaskRepository'
import type { Task } from '../domain/task'

function setup(initial: Task[] = []) {
  let saved = initial
  const repository: TaskRepository = {
    load: () => saved,
    save: vi.fn((tasks: Task[]) => {
      saved = tasks
    }),
  }
  let id = 0
  const service = new TaskService(
    repository,
    () => `id-${++id}`,
    () => new Date('2025-04-03T12:00:00.000Z'),
  )
  service.load()
  return { service, repository }
}

const defaultFilters: TaskFilters = {
  query: '',
  status: 'all',
  priority: 'all',
  due: 'all',
  sort: 'created-desc',
}

describe('TaskService', () => {
  it('creates, edits, completes, reopens, and deletes tasks with persisted changes', () => {
    const { service, repository } = setup()
    const [created] = service.add({ title: ' Plan ', description: 'Opis' })
    expect(created).toMatchObject({
      id: 'id-1',
      title: 'Plan',
      completed: false,
      priority: 'medium',
      createdAt: '2025-04-03T12:00:00.000Z',
      completedAt: null,
    })
    const [edited] = service.update(created.id, { title: 'Plan tygodnia', priority: 'high' })
    expect(edited).toMatchObject({
      id: created.id,
      createdAt: created.createdAt,
      title: 'Plan tygodnia',
      priority: 'high',
      completed: false,
    })
    const [completed] = service.toggle(created.id)
    expect(completed.completed).toBe(true)
    expect(completed.completedAt).toBe('2025-04-03T12:00:00.000Z')
    const [reopened] = service.toggle(created.id)
    expect(reopened.completed).toBe(false)
    expect(reopened.completedAt).toBeNull()
    expect(service.delete(created.id)).toEqual([])
    expect(repository.save).toHaveBeenCalledTimes(5)
  })

  it('retains the last state when persistence fails and enforces the collection limit', () => {
    const { service, repository } = setup()
    vi.mocked(repository.save).mockImplementationOnce(() => {
      throw new Error('quota')
    })
    expect(() => service.add({ title: 'Nie zapisano' })).toThrow('quota')
    expect(service.getTasks()).toEqual([])

    const tasks = Array.from({ length: 1000 }, (_, index) => makeTask(index))
    const full = setup(tasks).service
    expect(() => full.add({ title: 'Ponad limit' })).toThrow(TaskLimitError)
  })

  it('calculates independent counters and combines search and filters', () => {
    const tasks = [
      makeTask(1, {
        title: 'Zakupy',
        description: 'Mleko',
        priority: 'high',
        dueDate: '2025-04-03',
      }),
      makeTask(2, { title: 'Telefon', completed: true, completedAt: '2025-04-02T10:00:00.000Z' }),
      makeTask(3, { title: 'Raport', dueDate: '2025-04-02' }),
    ]
    const { service } = setup(tasks)
    expect(service.counts()).toEqual({ all: 3, active: 2, completed: 1 })
    expect(
      service
        .filterAndSort(
          { ...defaultFilters, query: 'MLE', status: 'active', priority: 'high', due: 'today' },
          '2025-04-03',
        )
        .map((task) => task.id),
    ).toEqual(['id-1'])
    expect(service.filterAndSort({ ...defaultFilters, due: 'overdue' }, '2025-04-03')).toHaveLength(
      1,
    )
  })

  it('sorts without mutating stored order and puts missing due dates last', () => {
    const tasks = [
      makeTask(1, { title: 'Żaba', dueDate: null }),
      makeTask(2, { title: 'Ala', dueDate: '2025-04-05' }),
      makeTask(3, { title: 'Ela', dueDate: '2025-04-04' }),
    ]
    const { service } = setup(tasks)
    expect(
      service
        .filterAndSort({ ...defaultFilters, sort: 'due-asc' }, '2025-04-03')
        .map((task) => task.id),
    ).toEqual(['id-3', 'id-2', 'id-1'])
    expect(
      service
        .filterAndSort({ ...defaultFilters, sort: 'title-asc' }, '2025-04-03')
        .map((task) => task.title),
    ).toEqual(['Ala', 'Ela', 'Żaba'])
    expect(service.getTasks().map((task) => task.id)).toEqual(['id-1', 'id-2', 'id-3'])
  })
})

function makeTask(index: number, overrides: Partial<Task> = {}): Task {
  return {
    id: `id-${index}`,
    title: `Zadanie ${index}`,
    description: '',
    completed: false,
    priority: 'medium',
    dueDate: null,
    createdAt: `2025-04-${String(Math.min(index, 28)).padStart(2, '0')}T10:00:00.000Z`,
    updatedAt: '2025-04-03T10:00:00.000Z',
    completedAt: null,
    ...overrides,
  }
}
