export function objectURLfromFile(file: Blob) {
  if (typeof window["createObjectURL"] === "function") {
    return window["createObjectURL"](file)
  } else if (window.URL != undefined) {
    return window.URL.createObjectURL(file)
  } else if (window.webkitURL != undefined) {
    return window.webkitURL.createObjectURL(file)
  }
}
export function FileToBase64(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const base64 = btoa(reader.result as string)
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsBinaryString(file)
  })
}
export function blobToFile(blob: Blob, name: string) {
  return new File([blob], name, { type: blob.type })
}
