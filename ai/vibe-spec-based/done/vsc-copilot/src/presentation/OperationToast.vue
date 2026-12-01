<template>
  <div
    ref="toastElement"
    class="toast align-items-center border-0 shadow"
    role="status"
    aria-live="polite"
    aria-atomic="true"
  >
    <div class="d-flex">
      <div class="toast-body">
        {{ message }}
      </div>
      <button
        type="button"
        class="btn-close me-2 m-auto"
        aria-label="Zamknij komunikat"
        @click="toast?.hide()"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { Toast } from 'bootstrap'

export default defineComponent({
  name: 'OperationToast',
  props: { message: { type: String, required: true } },
  data() {
    return { toast: null as Toast | null }
  },
  watch: {
    message(value: string) {
      if (value) this.toast?.show()
    },
  },
  mounted() {
    this.toast = new Toast(this.$refs.toastElement as HTMLElement, { delay: 3200 })
    if (this.message) this.toast.show()
  },
  beforeUnmount() {
    this.toast?.dispose()
  },
})
</script>
