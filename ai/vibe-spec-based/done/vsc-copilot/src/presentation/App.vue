<template>
  <div class="app-shell min-vh-100" :data-bs-theme="theme">
    <header class="app-header">
      <div class="container app-container">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <a
            class="brand d-flex align-items-center gap-3 text-decoration-none"
            href="#"
            @click.prevent
          >
            <span class="brand-mark" aria-hidden="true"><i class="bi bi-check2-square" /></span>
            <span>
              <span class="brand-title d-block">Moje zadania</span>
              <span class="brand-subtitle d-block">Małe kroki, wielkie sprawy</span>
            </span>
          </a>
          <div class="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              class="btn btn-outline-secondary theme-button"
              :aria-label="theme === 'light' ? 'Włącz ciemny motyw' : 'Włącz jasny motyw'"
              @click="toggleTheme"
            >
              <i :class="theme === 'light' ? 'bi bi-moon-stars' : 'bi bi-sun'" aria-hidden="true" />
              <span class="ms-2">{{ theme === 'light' ? 'Ciemny motyw' : 'Jasny motyw' }}</span>
            </button>
            <button
              type="button"
              class="btn btn-primary new-task-button"
              :disabled="!canModify"
              @click="openCreate"
            >
              <i class="bi bi-plus-lg me-2" aria-hidden="true" />Nowe zadanie
            </button>
          </div>
        </div>
      </div>
    </header>

    <main class="container app-container py-4 py-lg-5">
      <div
        v-if="errorMessage"
        class="alert alert-danger d-flex align-items-start gap-2"
        role="alert"
      >
        <i class="bi bi-exclamation-triangle-fill mt-1" aria-hidden="true" />
        <div class="flex-grow-1">
          {{ errorMessage }}
        </div>
        <button
          v-if="loadFailed"
          type="button"
          class="btn btn-sm btn-outline-danger flex-shrink-0"
          @click="reloadTasks"
        >
          Spróbuj ponownie
        </button>
        <button
          v-else
          type="button"
          class="btn-close"
          aria-label="Zamknij komunikat"
          @click="errorMessage = ''"
        />
      </div>
      <div v-if="loadFailed" class="alert alert-warning" role="status">
        Zarządzanie zadaniami jest zablokowane do czasu poprawnego odczytu zapisanych danych. Nie
        zmieniliśmy ani nie usunęliśmy Twoich zapisów.
      </div>

      <section class="welcome-row mb-4" aria-labelledby="welcome-title">
        <div>
          <p class="eyebrow mb-2">Twoja przestrzeń do działania</p>
          <h1 id="welcome-title" class="welcome-title mb-2">Dzień dobry!</h1>
          <p class="welcome-copy mb-0">
            Zbierz swoje sprawy w jednym miejscu i skup się na tym, co ważne.
          </p>
        </div>
      </section>

      <section class="row g-3 mb-4" aria-label="Podsumowanie zadań">
        <div class="col-12 col-sm-4">
          <div class="summary-card summary-card--all h-100">
            <span class="summary-icon"><i class="bi bi-inboxes" aria-hidden="true" /></span>
            <div>
              <span class="summary-label">Wszystkie</span><strong>{{ counts.all }}</strong>
            </div>
          </div>
        </div>
        <div class="col-12 col-sm-4">
          <div class="summary-card summary-card--active h-100">
            <span class="summary-icon"><i class="bi bi-hourglass-split" aria-hidden="true" /></span>
            <div>
              <span class="summary-label">Aktywne</span><strong>{{ counts.active }}</strong>
            </div>
          </div>
        </div>
        <div class="col-12 col-sm-4">
          <div class="summary-card summary-card--done h-100">
            <span class="summary-icon"><i class="bi bi-check2-circle" aria-hidden="true" /></span>
            <div>
              <span class="summary-label">Ukończone</span><strong>{{ counts.completed }}</strong>
            </div>
          </div>
        </div>
      </section>

      <section class="task-panel" aria-labelledby="tasks-heading">
        <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-3">
          <div>
            <p class="eyebrow mb-1">Lista zadań</p>
            <h2 id="tasks-heading" class="h4 mb-0">Twoje zadania</h2>
          </div>
          <span class="result-count" aria-live="polite">{{ visibleTasks.length }} wyników</span>
        </div>
        <div class="filter-panel mb-4">
          <label class="visually-hidden" for="task-search">Szukaj zadań</label>
          <div class="search-control">
            <i class="bi bi-search" aria-hidden="true" />
            <input
              id="task-search"
              v-model="filters.query"
              type="search"
              class="form-control"
              placeholder="Szukaj zadań…"
            />
          </div>
          <label class="visually-hidden" for="status-filter">Filtruj według statusu</label>
          <select id="status-filter" v-model="filters.status" class="form-select">
            <option value="all">Każdy status</option>
            <option value="active">Aktywne</option>
            <option value="completed">Ukończone</option>
          </select>
          <label class="visually-hidden" for="priority-filter">Filtruj według priorytetu</label>
          <select id="priority-filter" v-model="filters.priority" class="form-select">
            <option value="all">Każdy priorytet</option>
            <option value="low">Niski priorytet</option>
            <option value="medium">Średni priorytet</option>
            <option value="high">Wysoki priorytet</option>
          </select>
          <label class="visually-hidden" for="due-filter">Filtruj według terminu</label>
          <select id="due-filter" v-model="filters.due" class="form-select">
            <option value="all">Każdy termin</option>
            <option value="today">Na dziś</option>
            <option value="overdue">Przeterminowane</option>
            <option value="no-date">Bez terminu</option>
          </select>
          <label class="visually-hidden" for="sort-order">Sortuj zadania</label>
          <select id="sort-order" v-model="filters.sort" class="form-select sort-select">
            <option value="created-desc">Najnowsze</option>
            <option value="created-asc">Najstarsze</option>
            <option value="priority-desc">Priorytet: wysoki–niski</option>
            <option value="due-asc">Termin: najbliższy</option>
            <option value="title-asc">Tytuł: A–Z</option>
          </select>
          <button
            type="button"
            class="btn btn-outline-secondary reset-button"
            @click="resetFilters"
          >
            Wyczyść
          </button>
        </div>

        <div v-if="visibleTasks.length" class="row g-3">
          <div v-for="task in visibleTasks" :key="task.id" class="col-12 col-lg-6">
            <TaskCard
              :task="task"
              :overdue="isOverdue(task, today)"
              @toggle="toggleTask"
              @edit="openEdit"
              @remove="openDelete"
            />
          </div>
        </div>
        <div v-else-if="loadFailed" class="empty-state empty-state--compact">
          <span class="empty-icon"><i class="bi bi-exclamation-circle" aria-hidden="true" /></span>
          <h3 class="h5">Nie można wczytać zadań</h3>
          <p>Po przywróceniu dostępu do zapisanych danych spróbuj ponownie.</p>
        </div>
        <div v-else-if="tasks.length === 0" class="empty-state">
          <span class="empty-icon"><i class="bi bi-clipboard2-check" aria-hidden="true" /></span>
          <h3 class="h5">Twoja lista jest jeszcze pusta</h3>
          <p>Dodaj pierwsze zadanie, aby zaplanować swój dzień.</p>
          <button type="button" class="btn btn-primary" :disabled="!canModify" @click="openCreate">
            <i class="bi bi-plus-lg me-2" aria-hidden="true" />Dodaj pierwsze zadanie
          </button>
        </div>
        <div v-else class="empty-state empty-state--compact">
          <span class="empty-icon"><i class="bi bi-search" aria-hidden="true" /></span>
          <h3 class="h5">Nie znaleziono zadań</h3>
          <p>Zmień wyszukiwanie lub filtry, aby zobaczyć zadania.</p>
          <button type="button" class="btn btn-outline-primary" @click="resetFilters">
            Wyczyść filtry
          </button>
        </div>
      </section>
      <p class="privacy-note mt-4 mb-0">
        <i class="bi bi-shield-lock me-1" aria-hidden="true" />
        Twoje zadania pozostają w pamięci tej przeglądarki.
      </p>
    </main>

    <TaskFormModal :show="formOpen" :task="selectedTask" @save="saveTask" @close="closeForm" />
    <ConfirmDeleteModal
      :show="deleteOpen"
      :task="selectedTask"
      @confirm="deleteTask"
      @close="closeDelete"
    />
    <div class="toast-container position-fixed bottom-0 end-0 p-3">
      <OperationToast :key="toastKey" :message="toastMessage" />
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import type { TaskService, TaskFilters } from '../application/TaskService'
import type { Task, TaskInput } from '../domain/task'
import { isOverdue, localCalendarDate } from '../domain/task'
import TaskCard from './TaskCard.vue'
import TaskFormModal from './TaskFormModal.vue'
import ConfirmDeleteModal from './ConfirmDeleteModal.vue'
import OperationToast from './OperationToast.vue'

const THEME_KEY = 'todo.theme'

export default defineComponent({
  name: 'App',
  components: { TaskCard, TaskFormModal, ConfirmDeleteModal, OperationToast },
  props: {
    service: { type: Object as PropType<TaskService>, required: true },
  },
  data() {
    return {
      tasks: [] as Task[],
      filters: {
        query: '',
        status: 'all',
        priority: 'all',
        due: 'all',
        sort: 'created-desc',
      } as TaskFilters,
      selectedTask: null as Task | null,
      formOpen: false,
      deleteOpen: false,
      theme: 'light' as 'light' | 'dark',
      errorMessage: '',
      loadFailed: false,
      toastMessage: '',
      toastKey: 0,
      today: localCalendarDate(),
      dateTimer: 0,
    }
  },
  computed: {
    counts() {
      void this.tasks
      return this.service.counts()
    },
    visibleTasks(): Task[] {
      void this.tasks
      return this.service.filterAndSort(this.filters, this.today)
    },
    canModify(): boolean {
      return !this.loadFailed
    },
  },
  created() {
    this.reloadTasks()
    this.loadTheme()
  },
  mounted() {
    this.applyTheme()
    this.dateTimer = window.setInterval(() => {
      this.today = localCalendarDate()
    }, 60_000)
  },
  beforeUnmount() {
    window.clearInterval(this.dateTimer)
  },
  methods: {
    isOverdue,
    reloadTasks() {
      try {
        this.tasks = this.service.load()
        this.loadFailed = false
        this.errorMessage = ''
      } catch (error) {
        this.tasks = []
        this.loadFailed = true
        this.errorMessage = error instanceof Error ? error.message : 'Nie udało się odczytać zadań.'
      }
    },
    loadTheme() {
      try {
        const stored = window.localStorage.getItem(THEME_KEY)
        this.theme =
          stored === 'light' || stored === 'dark'
            ? stored
            : window.matchMedia('(prefers-color-scheme: dark)').matches
              ? 'dark'
              : 'light'
      } catch {
        this.theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
        this.errorMessage =
          'Nie można odczytać ustawienia motywu. Zastosowano preferencję systemową.'
      }
    },
    applyTheme() {
      document.documentElement.setAttribute('data-bs-theme', this.theme)
    },
    toggleTheme() {
      this.theme = this.theme === 'light' ? 'dark' : 'light'
      this.applyTheme()
      try {
        window.localStorage.setItem(THEME_KEY, this.theme)
        if (!this.loadFailed) this.errorMessage = ''
      } catch {
        this.errorMessage =
          'Nie można zapisać ustawienia motywu. Zmiana będzie działać do zamknięcia strony.'
      }
    },
    openCreate() {
      if (!this.canModify) return
      this.selectedTask = null
      this.formOpen = true
    },
    openEdit(task: Task) {
      if (!this.canModify) return
      this.selectedTask = task
      this.formOpen = true
    },
    closeForm() {
      this.formOpen = false
      this.selectedTask = null
    },
    saveTask(input: TaskInput) {
      try {
        this.tasks = this.selectedTask
          ? this.service.update(this.selectedTask.id, input)
          : this.service.add(input)
        this.formOpen = false
        this.showToast(this.selectedTask ? 'Zapisano zmiany w zadaniu.' : 'Dodano nowe zadanie.')
        this.selectedTask = null
        this.errorMessage = ''
      } catch (error) {
        this.errorMessage =
          error instanceof Error ? error.message : 'Nie udało się zapisać zadania.'
      }
    },
    openDelete(task: Task) {
      if (!this.canModify) return
      this.selectedTask = task
      this.deleteOpen = true
    },
    closeDelete() {
      this.deleteOpen = false
      this.selectedTask = null
    },
    deleteTask() {
      if (!this.selectedTask) return
      try {
        this.tasks = this.service.delete(this.selectedTask.id)
        this.deleteOpen = false
        this.showToast('Usunięto zadanie.')
        this.selectedTask = null
        this.errorMessage = ''
      } catch (error) {
        this.errorMessage = error instanceof Error ? error.message : 'Nie udało się usunąć zadania.'
      }
    },
    toggleTask(id: string) {
      try {
        this.tasks = this.service.toggle(id)
        this.showToast('Zmieniono status zadania.')
        this.errorMessage = ''
      } catch (error) {
        this.errorMessage =
          error instanceof Error ? error.message : 'Nie udało się zmienić statusu zadania.'
      }
    },
    resetFilters() {
      this.filters = {
        query: '',
        status: 'all',
        priority: 'all',
        due: 'all',
        sort: 'created-desc',
      }
    },
    showToast(message: string) {
      this.toastMessage = message
      this.toastKey += 1
    },
  },
})
</script>
