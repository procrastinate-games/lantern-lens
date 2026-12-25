class EventBus {
  constructor() {
    this.listeners = {}
  }

  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = []
    }
    this.listeners[event].push(callback)
    return this
  }

  off(event, callback) {
    if (!this.listeners[event]) return this
    this.listeners[event] = this.listeners[event].filter((cb) => cb !== callback)
    return this
  }

  emit(event, data) {
    if (!this.listeners[event]) return this
    this.listeners[event].forEach((callback) => {
      try {
        callback(data)
      } catch (err) {
        console.error(`EventBus error in ${event}:`, err)
      }
    })
    return this
  }

  removeAll() {
    this.listeners = {}
    return this
  }
}

export const eventBus = new EventBus()
export const Events = { INPUT: 'game:input', RENDER: 'game:render', SFX: 'sound:play' }
