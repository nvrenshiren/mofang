export function awaitForTime(time: number) {
  return new Promise<boolean>(resolve => {
    setTimeout(() => {
      resolve(!0)
    }, time)
  })
}
