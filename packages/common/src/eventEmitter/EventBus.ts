import EventEmitter from "eventemitter3"

declare global {
  interface Window {
    eventList: EventEmitter<eventList.data>
  }
  export namespace eventList {
    interface data {}
  }
}

export const EventBus = new EventEmitter<eventList.data>()
if (
  process.env.NODE_ENV !== "production" &&
  typeof window !== "undefined"
) {
  window.eventList = EventBus
}
export { EventEmitter }
