interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

type TodoFilter = "all" | "active" | "completed";

class ToDo {
  private readonly storageKey = "todo-list-items";
  private readonly items: TodoItem[] = [];
  private filter: TodoFilter = "all";

  private readonly form = document.querySelector<HTMLFormElement>("#todo-form")!;
  private readonly input = document.querySelector<HTMLInputElement>("#todo-input")!;
  private readonly list = document.querySelector<HTMLUListElement>("#todo-list")!;
  private readonly count = document.querySelector<HTMLElement>("#todo-count")!;
  private readonly emptyState = document.querySelector<HTMLElement>("#empty-state")!;
  private readonly clearCompletedButton = document.querySelector<HTMLButtonElement>("#clear-completed")!;
  private readonly errorBox = document.querySelector<HTMLElement>("#app-error")!;

  run(): void {
    this.load();
    this.form.addEventListener("submit", event => this.addItem(event));
    this.list.addEventListener("change", event => this.toggleItem(event));
    this.list.addEventListener("click", event => this.removeItem(event));
    this.clearCompletedButton.addEventListener("click", () => this.clearCompleted());

    document.querySelectorAll<HTMLButtonElement>(".filter-button").forEach(button => {
      button.addEventListener("click", () => {
        this.filter = button.dataset.filter as TodoFilter;
        document.querySelectorAll<HTMLButtonElement>(".filter-button").forEach(filterButton => {
          const isActive = filterButton === button;
          filterButton.classList.toggle("active", isActive);
          filterButton.setAttribute("aria-pressed", String(isActive));
        });
        this.render();
      });
    });

    this.render();
  }

  private load(): void {
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved === null) return;

      const parsed: unknown = JSON.parse(saved);
      if (
        !Array.isArray(parsed) ||
        !parsed.every((item: unknown) =>
          typeof item === "object" &&
          item !== null &&
          "id" in item &&
          typeof item.id === "string" &&
          "title" in item &&
          typeof item.title === "string" &&
          "completed" in item &&
          typeof item.completed === "boolean" &&
          "createdAt" in item &&
          typeof item.createdAt === "string"
        )
      ) {
        throw new Error("Zapisane zadania mają nieprawidłowy format.");
      }

      this.items.push(...parsed);
    } catch (error) {
      this.showError(`Nie udało się odczytać zadań: ${this.errorMessage(error)}`);
    }
  }

  private addItem(event: SubmitEvent): void {
    event.preventDefault();
    const title = this.input.value.trim();
    if (!title) {
      this.input.focus();
      return;
    }

    this.items.unshift({
      id: crypto.randomUUID(),
      title,
      completed: false,
      createdAt: new Date().toISOString()
    });
    this.input.value = "";
    this.save();
    this.render();
    this.input.focus();
  }

  private toggleItem(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !target.matches("[data-action='toggle']")) return;

    const item = this.items.find(todo => todo.id === target.dataset.id);
    if (!item) return;
    item.completed = target.checked;
    this.save();
    this.render();
  }

  private removeItem(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const button = target.closest<HTMLButtonElement>("[data-action='remove']");
    if (!button) return;
    const index = this.items.findIndex(todo => todo.id === button.dataset.id);
    if (index === -1) return;
    this.items.splice(index, 1);
    this.save();
    this.render();
  }

  private clearCompleted(): void {
    for (let index = this.items.length - 1; index >= 0; index--) {
      if (this.items[index].completed) this.items.splice(index, 1);
    }
    this.save();
    this.render();
  }

  private save(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.items));
      this.errorBox.classList.add("d-none");
    } catch (error) {
      this.showError(`Nie udało się zapisać zadań: ${this.errorMessage(error)}`);
    }
  }

  private render(): void {
    this.list.replaceChildren();
    const visibleItems = this.items.filter(item => {
      if (this.filter === "active") return !item.completed;
      if (this.filter === "completed") return item.completed;
      return true;
    });

    visibleItems.forEach(item => this.list.append(this.createItemElement(item)));
    const remaining = this.items.filter(item => !item.completed).length;
    this.count.textContent = `${remaining} ${this.pluralize(remaining)} do zrobienia`;
    this.emptyState.classList.toggle("d-none", visibleItems.length > 0);
    this.clearCompletedButton.classList.toggle("d-none", !this.items.some(item => item.completed));
  }

  private createItemElement(item: TodoItem): HTMLLIElement {
    const row = document.createElement("li");
    row.className = "list-group-item d-flex align-items-center gap-3";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "form-check-input m-0";
    checkbox.checked = item.completed;
    checkbox.dataset.action = "toggle";
    checkbox.dataset.id = item.id;
    checkbox.setAttribute("aria-label", `Oznacz „${item.title}” jako ${item.completed ? "aktywne" : "ukończone"}`);

    const title = document.createElement("span");
    title.className = `todo-title flex-grow-1${item.completed ? " is-completed" : ""}`;
    title.textContent = item.title;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "btn btn-sm btn-outline-secondary remove-button";
    removeButton.dataset.action = "remove";
    removeButton.dataset.id = item.id;
    removeButton.setAttribute("aria-label", `Usuń zadanie: ${item.title}`);
    removeButton.textContent = "Usuń";

    row.append(checkbox, title, removeButton);
    return row;
  }

  private pluralize(count: number): string {
    if (count === 1) return "zadanie";
    const lastTwoDigits = count % 100;
    const lastDigit = count % 10;
    if (lastTwoDigits < 12 || lastTwoDigits > 14) {
      if (lastDigit >= 2 && lastDigit <= 4) return "zadania";
    }
    return "zadań";
  }

  private showError(message: string): void {
    this.errorBox.textContent = message;
    this.errorBox.classList.remove("d-none");
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : "nieznany błąd";
  }
}

new ToDo().run();
