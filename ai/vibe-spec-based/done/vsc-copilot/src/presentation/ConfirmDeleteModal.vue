<template>
  <div
    ref="modalElement"
    class="modal fade"
    tabindex="-1"
    aria-labelledby="delete-title"
    aria-hidden="true"
  >
    <div class="modal-dialog modal-dialog-centered modal-sm">
      <div class="modal-content">
        <div class="modal-header">
          <h2 id="delete-title" class="modal-title fs-5">Usunąć zadanie?</h2>
          <button type="button" class="btn-close" aria-label="Zamknij" @click="close" />
        </div>
        <div class="modal-body">
          Czy na pewno chcesz usunąć zadanie <strong>{{ task?.title }}</strong>? Tej operacji nie
          można cofnąć.
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline-secondary" @click="close">Anuluj</button>
          <button type="button" class="btn btn-danger" @click="$emit('confirm')">Usuń</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, nextTick, type PropType } from 'vue'
import { Modal } from 'bootstrap'
import type { Task } from '../domain/task'

export default defineComponent({
  name: 'ConfirmDeleteModal',
  props: {
    show: { type: Boolean, required: true },
    task: { type: Object as PropType<Task | null>, default: null },
  },
  emits: { confirm: () => true, close: () => true },
  data() {
    return {
      modal: null as Modal | null,
      returnFocusElement: null as HTMLElement | null,
    }
  },
  watch: {
    show(visible: boolean) {
      if (visible) {
        this.returnFocusElement = document.activeElement as HTMLElement | null
        void nextTick(() => this.modal?.show())
      } else this.modal?.hide()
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
