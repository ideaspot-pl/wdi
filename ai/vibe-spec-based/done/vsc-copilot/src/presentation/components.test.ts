import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import App from './App.vue'
import ConfirmDeleteModal from './ConfirmDeleteModal.vue'
import OperationToast from './OperationToast.vue'
import TaskCard from './TaskCard.vue'
import TaskFormModal from './TaskFormModal.vue'
import { TaskService } from '../application/TaskService'
import type { TaskRepository } from '../domain/TaskRepository'
import type { Task } from '../domain/task'

vi.mock('bootstrap', () => ({
  Modal: class {
    constructor(private readonly element: HTMLElement) {}

    show() {
      this.element.classList.add('show')
      this.element.focus()
    }

    hide() {
      this.element.classList.remove('show')
      this.element.dispatchEvent(new Event('hidden.bs.modal'))
    }

    dispose() {}
  },
  Toast: class {
    constructor(private readonly element: HTMLElement) {}

    show() {
      this.element.classList.add('show')
    }

    hide() {
      this.element.classList.remove('show')
    }

    dispose() {}
  },
}))

afterEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('data-bs-theme')
  vi.restoreAllMocks()
})

describe('presentation components', () => {
  it('renders task details and emits task actions', async () => {
    const task = makeTask({
      title: 'Ważny tytuł',
      description: 'Szczegóły',
      priority: 'high',
      dueDate: '2025-03-08',
    })
    const wrapper = mount(TaskCard, { props: { task, overdue: true } })
    expect(wrapper.text()).toContain('Szczegóły')
    expect(wrapper.text()).toContain('Przeterminowane')
    expect(wrapper.text()).toContain('Wysoki')
    await wrapper.get('input[type="checkbox"]').setValue(true)
    await wrapper.get('[aria-label="Edytuj zadanie: Ważny tytuł"]').trigger('click')
    await wrapper.get('[aria-label="Usuń zadanie: Ważny tytuł"]').trigger('click')
    expect(wrapper.emitted('toggle')?.[0]).toEqual([task.id])
    expect(wrapper.emitted('edit')?.[0]).toEqual([task])
    expect(wrapper.emitted('remove')?.[0]).toEqual([task])
    wrapper.unmount()

    const completed = mount(TaskCard, {
      props: { task: makeTask({ completed: true, completedAt: '2025-01-02T00:00:00.000Z' }) },
    })
    expect(completed.text()).toContain('Ukończone')
    expect(completed.find('.task-description').exists()).toBe(false)
    completed.unmount()
  })

  it('validates form data and keeps a submitted form open for the parent', async () => {
    const wrapper = mount(TaskFormModal, { props: { show: false } })
    wrapper.vm.submit()
    expect(wrapper.vm.errors.title).toBeTruthy()
    expect(wrapper.emitted('save')).toBeUndefined()
    wrapper.vm.form = {
      title: 'Zadanie',
      description: 'Opis',
      priority: 'high',
      dueDate: '2025-03-08',
    }
    wrapper.vm.submit()
    expect(wrapper.emitted('save')?.[0]).toEqual([
      { title: 'Zadanie', description: 'Opis', priority: 'high', dueDate: '2025-03-08' },
    ])
    expect(wrapper.vm.form.title).toBe('Zadanie')
    wrapper.unmount()

    const task = makeTask({ title: 'Poprzednia wartość', dueDate: '2025-03-08' })
    const editing = mount(TaskFormModal, { props: { show: false, task } })
    editing.vm.resetForm()
    expect(editing.vm.form).toMatchObject({ title: task.title, dueDate: task.dueDate })
    editing.vm.close()
    editing.unmount()

    const trigger = document.createElement('button')
    document.body.append(trigger)
    trigger.focus()
    const focusManaged = mount(TaskFormModal, { props: { show: false } })
    await focusManaged.setProps({ show: true })
    await Promise.resolve()
    focusManaged.vm.close()
    expect(document.activeElement).toBe(trigger)
    focusManaged.unmount()
    trigger.remove()
  })

  it('confirms deletion and shows toast notices on new messages', async () => {
    const task = makeTask()
    const dialog = mount(ConfirmDeleteModal, { props: { show: false, task } })
    await dialog.get('.btn-danger').trigger('click')
    expect(dialog.emitted('confirm')).toHaveLength(1)
    dialog.vm.onHidden()
    expect(dialog.emitted('close')).toHaveLength(1)
    dialog.unmount()

    const toast = mount(OperationToast, { props: { message: 'Zapisano' } })
    expect(toast.element.classList.contains('show')).toBe(true)
    await toast.setProps({ message: 'Usunięto' })
    expect(toast.element.classList.contains('show')).toBe(true)
    toast.unmount()
  })
})

describe('main task screen', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: false }),
    })
  })

  it('loads the theme and completes create, edit, status, deletion, filtering, and reset flows', () => {
    localStorage.setItem('todo.theme', 'dark')
    const { service } = setup()
    const wrapper = mount(App, { props: { service } })
    expect(wrapper.vm.theme).toBe('dark')
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')

    wrapper.vm.openCreate()
    wrapper.vm.saveTask({ title: 'Pierwsze', description: 'Próba', priority: 'high' })
    expect(wrapper.vm.counts).toEqual({ all: 1, active: 1, completed: 0 })
    expect(wrapper.vm.toastMessage).toBe('Dodano nowe zadanie.')
    const created = service.getTasks()[0]

    wrapper.vm.openEdit(created)
    wrapper.vm.saveTask({ title: 'Zmienione', priority: 'low' })
    expect(service.getTasks()[0].title).toBe('Zmienione')
    wrapper.vm.toggleTask(created.id)
    expect(wrapper.vm.counts.completed).toBe(1)
    wrapper.vm.filters.query = 'brak dopasowania'
    expect(wrapper.vm.visibleTasks).toEqual([])
    wrapper.vm.resetFilters()
    expect(wrapper.vm.visibleTasks).toHaveLength(1)
    wrapper.vm.openDelete(service.getTasks()[0])
    wrapper.vm.deleteTask()
    expect(wrapper.vm.counts.all).toBe(0)
    wrapper.vm.toggleTheme()
    expect(wrapper.vm.theme).toBe('light')
    expect(localStorage.getItem('todo.theme')).toBe('light')
    wrapper.unmount()
  })

  it('blocks changes until data loads and reports persistence and theme failures', () => {
    let loadFails = true
    let saveFails = false
    const repository: TaskRepository = {
      load: () => {
        if (loadFails) throw new Error('Brak odczytu')
        return [makeTask()]
      },
      save: () => {
        if (saveFails) throw new Error('Brak zapisu')
      },
    }
    const service = new TaskService(repository)
    const wrapper = mount(App, { props: { service } })
    expect(wrapper.vm.canModify).toBe(false)
    expect(wrapper.vm.errorMessage).toBe('Brak odczytu')
    loadFails = false
    wrapper.vm.reloadTasks()
    expect(wrapper.vm.canModify).toBe(true)

    saveFails = true
    wrapper.vm.toggleTask('task-1')
    expect(wrapper.vm.errorMessage).toBe('Brak zapisu')
    expect(wrapper.vm.counts.active).toBe(1)
    wrapper.vm.openEdit(service.getTasks()[0])
    wrapper.vm.saveTask({ title: 'Nie zapisano' })
    expect(wrapper.vm.errorMessage).toBe('Brak zapisu')
    wrapper.vm.openDelete(service.getTasks()[0])
    wrapper.vm.deleteTask()
    expect(wrapper.vm.counts.all).toBe(1)

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    wrapper.vm.toggleTheme()
    expect(wrapper.vm.errorMessage).toContain('motywu')
    wrapper.unmount()
  })
})

function setup(initial: Task[] = []) {
  let tasks = initial
  const service = new TaskService({
    load: () => tasks,
    save: (next) => {
      tasks = next
    },
  })
  service.load()
  return { service }
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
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
