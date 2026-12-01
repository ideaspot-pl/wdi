import { describe, expect, it, vi } from 'vitest'
import { LocalStorageTaskRepository, TaskStorageError } from './LocalStorageTaskRepository'
import type { Task } from '../domain/task'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    title: 'Test',
    description: '',
    completed: false,
    priority: 'medium',
    dueDate: null,
    createdAt: '2025-01-01T10:00:00.000Z',
    updatedAt: '2025-01-01T10:00:00.000Z',
    completedAt: null,
    ...overrides,
  }
}

function makeStorage(raw: string | null = null) {
  const values = new Map<string, string>()
  if (raw !== null) values.set('todo.tasks', raw)
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => values.set(key, value)),
    values,
  }
}

describe('LocalStorageTaskRepository', () => {
  it('loads absent data as empty and round-trips the versioned schema', () => {
    const storage = makeStorage()
    const repository = new LocalStorageTaskRepository(storage)
    expect(repository.load()).toEqual([])
    repository.save([makeTask()])
    expect(JSON.parse(storage.values.get('todo.tasks') ?? '')).toEqual({
      version: 1,
      tasks: [makeTask()],
    })
    expect(repository.load()).toEqual([makeTask()])
  })

  it('rejects damaged JSON, schema, invalid tasks, and duplicate identifiers', () => {
    for (const raw of [
      '{broken',
      JSON.stringify({ version: 2, tasks: [] }),
      JSON.stringify({ version: 1, tasks: [{ ...makeTask(), dueDate: '2025-02-30' }] }),
      JSON.stringify({ version: 1, tasks: [{ ...makeTask(), id: 'not-a-uuid' }] }),
      JSON.stringify({ version: 1, tasks: [makeTask(), makeTask()] }),
    ]) {
      expect(() => new LocalStorageTaskRepository(makeStorage(raw)).load()).toThrow(
        TaskStorageError,
      )
    }
  })

  it('surfaces read and write failures without converting them into success', () => {
    const readFailure = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: vi.fn(),
    }
    expect(() => new LocalStorageTaskRepository(readFailure).load()).toThrow('Nie można odczytać')

    const writeFailure = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota')
      },
    }
    expect(() => new LocalStorageTaskRepository(writeFailure).save([makeTask()])).toThrow(
      'Nie udało się zapisać',
    )
  })
})
