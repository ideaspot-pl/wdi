<template>
  <div
    ref="modalElement"
    class="modal fade"
    tabindex="-1"
    :aria-labelledby="titleId"
    aria-hidden="true"
  >
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <form novalidate @submit.prevent="submit">
          <div class="modal-header">
            <h2 :id="titleId" class="modal-title fs-5">
              {{ task ? 'Edytuj zadanie' : 'Nowe zadanie' }}
            </h2>
            <button type="button" class="btn-close" aria-label="Zamknij" @click="close" />
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label for="task-title" class="form-label"
                >Tytuł <span aria-hidden="true">*</span></label
              >
              <input
                id="task-title"
                v-model="form.title"
                class="form-control"
                :class="{ 'is-invalid': errors.title }"
                maxlength="151"
                required
                :aria-describedby="errors.title ? 'title-error' : undefined"
                @input="clearError('title')"
              />
              <div v-if="errors.title" id="title-error" class="invalid-feedback">
                {{ errors.title }}
              </div>
            </div>
            <div class="mb-3">
              <label for="task-description" class="form-label">Opis</label>
              <textarea
                id="task-description"
                v-model="form.description"
                class="form-control"
                :class="{ 'is-invalid': errors.description }"
                rows="4"
                maxlength="2001"
                :aria-describedby="errors.description ? 'description-error' : undefined"
                @input="clearError('description')"
              />
              <div v-if="errors.description" id="description-error" class="invalid-feedback">
                {{ errors.description }}
              </div>
            </div>
            <div class="row g-3">
              <div class="col-sm-6">
                <label for="task-priority" class="form-label">Priorytet</label>
                <select
                  id="task-priority"
                  v-model="form.priority"
                  class="form-select"
                  :class="{ 'is-invalid': errors.priority }"
                  @change="clearError('priority')"
                >
                  <option value="low">Niski</option>
                  <option value="medium">Średni</option>
                  <option value="high">Wysoki</option>
                </select>
                <div v-if="errors.priority" class="invalid-feedback">
                  {{ errors.priority }}
                </div>
              </div>
              <div class="col-sm-6">
                <label for="task-due-date" class="form-label">Termin</label>
                <input
                  id="task-due-date"
                  v-model="form.dueDate"
                  type="date"
                  class="form-control"
                  :class="{ 'is-invalid': errors.dueDate }"
                  :aria-describedby="errors.dueDate ? 'due-date-error' : undefined"
                  @input="clearError('dueDate')"
                />
                <div v-if="errors.dueDate" id="due-date-error" class="invalid-feedback">
                  {{ errors.dueDate }}
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" @click="close">Anuluj</button>
            <button type="submit" class="btn btn-primary">
              {{ task ? 'Zapisz zmiany' : 'Dodaj zadanie' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, nextTick, type PropType } from 'vue'
import { Modal } from 'bootstrap'
import type { Task, TaskInput, TaskValidationErrors } from '../domain/task'
import { validateTaskInput } from '../domain/task'

export default defineComponent({
  name: 'TaskFormModal',
  props: {
    show: { type: Boolean, required: true },
    task: { type: Object as PropType<Task | null>, default: null },
  },
  emits: {
    save: (input: TaskInput) => typeof input.title === 'string',
    close: () => true,
  },
  data() {
    return {
      form: {
        title: '',
        description: '',
        priority: 'medium' as TaskInput['priority'],
        dueDate: '',
      },
      errors: {} as TaskValidationErrors,
      modal: null as Modal | null,
      returnFocusElement: null as HTMLElement | null,
      titleId: 'task-form-title',
    }
  },
  watch: {
    show(visible: boolean) {
      if (visible) {
        this.returnFocusElement = document.activeElement as HTMLElement | null
        this.resetForm()
        void nextTick(() => this.modal?.show())
      } else {
        this.modal?.hide()
      }
    },
  },
  mounted() {
    const element = this.$refs.modalElement as HTMLElement
    this.modal = new Modal(element)
    element.addEventListener('hidden.bs.modal', this.onHidden)
    if (this.show) this.modal.show()
  },
  beforeUnmount() {
    const element = this.$refs.modalElement as HTMLElement
    element.removeEventListener('hidden.bs.modal', this.onHidden)
    this.modal?.dispose()
  },
  methods: {
    resetForm() {
      this.errors = {}
      this.form = this.task
        ? {
            title: this.task.title,
            description: this.task.description,
            priority: this.task.priority,
            dueDate: this.task.dueDate ?? '',
          }
        : { title: '', description: '', priority: 'medium', dueDate: '' }
    },
    clearError(field: keyof TaskValidationErrors) {
      delete this.errors[field]
    },
    submit() {
      const input: TaskInput = {
        title: this.form.title,
        description: this.form.description,
        priority: this.form.priority,
        dueDate: this.form.dueDate || null,
      }
      this.errors = validateTaskInput(input)
      if (Object.keys(this.errors).length > 0) return
      this.$emit('save', input)
    },
    close() {
      this.modal?.hide()
    },
    onHidden() {
      this.$emit('close')
      const target = this.returnFocusElement
      this.returnFocusElement = null
      if (target?.isConnected) target.focus()
      else document.querySelector<HTMLElement>('.new-task-button')?.focus()
    },
  },
})
</script>
