<template>
  <article
    class="card task-card h-100"
    :class="{ 'task-card--completed': task.completed, 'task-card--overdue': overdue }"
  >
    <div class="card-body d-flex gap-3">
      <div class="pt-1">
        <input
          :id="`task-${task.id}`"
          class="form-check-input task-check"
          type="checkbox"
          :checked="task.completed"
          :aria-label="
            task.completed
              ? `Oznacz jako aktywne: ${task.title}`
              : `Oznacz jako ukończone: ${task.title}`
          "
          @change="$emit('toggle', task.id)"
        />
      </div>
      <div class="flex-grow-1 min-w-0">
        <div class="d-flex align-items-start justify-content-between gap-2">
          <h2
            class="h6 task-title mb-2"
            :class="{ 'text-decoration-line-through': task.completed }"
          >
            {{ task.title }}
          </h2>
          <div class="d-flex gap-1 flex-shrink-0">
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary icon-button"
              :aria-label="`Edytuj zadanie: ${task.title}`"
              @click="$emit('edit', task)"
            >
              <i class="bi bi-pencil" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="btn btn-sm btn-outline-danger icon-button"
              :aria-label="`Usuń zadanie: ${task.title}`"
              @click="$emit('remove', task)"
            >
              <i class="bi bi-trash3" aria-hidden="true" />
            </button>
          </div>
        </div>
        <p v-if="task.description" class="task-description mb-3">
          {{ task.description }}
        </p>
        <div class="d-flex flex-wrap align-items-center gap-2 small">
          <span class="priority-label" :class="`priority-label--${task.priority}`">
            Priorytet: {{ priorityLabel }}
          </span>
          <span v-if="task.dueDate" :class="{ 'text-danger fw-semibold': overdue }">
            <i class="bi bi-calendar3 me-1" aria-hidden="true" />
            {{ formatDate(task.dueDate) }}{{ overdue ? ' · Przeterminowane' : '' }}
          </span>
          <span v-if="task.completed" class="task-state">Ukończone</span>
        </div>
      </div>
    </div>
  </article>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import type { Task } from '../domain/task'

export default defineComponent({
  name: 'TaskCard',
  props: {
    task: { type: Object as PropType<Task>, required: true },
    overdue: { type: Boolean, default: false },
  },
  emits: {
    toggle: (id: string) => id.length > 0,
    edit: (task: Task) => task.id.length > 0,
    remove: (task: Task) => task.id.length > 0,
  },
  computed: {
    priorityLabel(): string {
      return { low: 'Niski', medium: 'Średni', high: 'Wysoki' }[this.task.priority]
    },
  },
  methods: {
    formatDate(value: string): string {
      const [year, month, day] = value.split('-').map(Number)
      return new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium' }).format(
        new Date(year, month - 1, day),
      )
    },
  },
})
</script>
