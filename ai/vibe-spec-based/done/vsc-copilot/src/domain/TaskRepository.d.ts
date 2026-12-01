import type { Task } from './task'

export interface TaskRepository {
  load(): Task[]
  save(tasks: Task[]): void
}
