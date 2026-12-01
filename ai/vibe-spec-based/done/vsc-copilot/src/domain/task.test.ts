import { describe, expect, it } from 'vitest'
import {
  isCalendarDate,
  isOverdue,
  normalizeTaskInput,
  TaskInputError,
  validateTaskInput,
  type Task,
} from './task'

describe('task input rules', () => {
  it('normalizes valid user input and applies defaults', () => {
    expect(normalizeTaskInput({ title: '  Zakupy  ' })).toEqual({
      title: 'Zakupy',
      description: '',
      priority: 'medium',
      dueDate: null,
    })
    expect(normalizeTaskInput({ title: 'Opis', description: '  tekst  ' }).description).toBe(
      '  tekst  ',
    )
  })

  it('rejects invalid lengths, priority, and calendar dates', () => {
    const errors = validateTaskInput({
      title: ' ',
      description: 'x'.repeat(2001),
      priority: 'urgent' as never,
      dueDate: '2025-02-29',
    })
    expect(errors).toMatchObject({
      title: expect.any(String),
      description: expect.any(String),
      priority: expect.any(String),
      dueDate: expect.any(String),
    })
    expect(() => normalizeTaskInput({ title: '' })).toThrow(TaskInputError)
  })

  it('accepts valid leap days and distinguishes overdue active tasks', () => {
    expect(isCalendarDate('2024-02-29')).toBe(true)
    expect(isCalendarDate('2024-02-30')).toBe(false)
    expect(isCalendarDate('0001-01-01')).toBe(true)
    const task = makeTask({ dueDate: '2025-03-08' })
    expect(isOverdue(task, '2025-03-08')).toBe(false)
    expect(isOverdue(task, '2025-03-09')).toBe(true)
    expect(isOverdue({ ...task, completed: true }, '2025-03-09')).toBe(false)
  })
})

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'id-1',
    title: 'Zadanie',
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
