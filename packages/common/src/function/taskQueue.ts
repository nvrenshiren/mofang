type TaskPriority = "low" | "medium" | "high"

interface ITask {
  id: string
  priority: TaskPriority
  execute(): Promise<void>
}

export class TaskQueue {
  tasks: Map<string, ITask> = new Map()
  paused: boolean = false

  public async add(task: ITask): Promise<void> {
    if (!this.tasks.has(task.id)) {
      this.tasks.set(task.id, task)
      await this.processTasks()
    }
  }

  public pause(): void {
    this.paused = true
  }

  public resume(): void {
    this.paused = false
    this.processTasks()
  }
  public delete(id: string) {
    this.tasks.delete(id)
  }
  async processTasks(): Promise<void> {
    if (!this.paused) {
      const highPriority = Array.from(this.tasks.values())
        .filter(task => task.priority === "high")
        .sort(() => Math.random() - 0.5)

      const mediumPriority = Array.from(this.tasks.values())
        .filter(task => task.priority === "medium")
        .sort(() => Math.random() - 0.5)

      const lowPriority = Array.from(this.tasks.values())
        .filter(task => task.priority === "low")
        .sort(() => Math.random() - 0.5)

      const sortedTasks = [...highPriority, ...mediumPriority, ...lowPriority]

      for (const task of sortedTasks) {
        try {
          await task.execute()
        } finally {
          this.delete(task.id)
        }
      }
    }
  }
}
