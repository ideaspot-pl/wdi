import { createApp } from 'vue'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './styles/main.less'
import App from './presentation/App.vue'
import { TaskService } from './application/TaskService'
import { LocalStorageTaskRepository } from './infrastructure/LocalStorageTaskRepository'

const storage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
}
const service = new TaskService(new LocalStorageTaskRepository(storage))
createApp(App, { service }).mount('#app')
