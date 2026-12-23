import { WebGLRenderer, WebGLRenderTarget } from "three"

export const ImageBitmapToBase64 = (data: ImageBitmap, quality = 0.7) => {
  let result = ""
  const canvas = document.createElement("canvas")
  canvas.width = data.width
  canvas.height = data.height
  canvas.getContext("2d")?.drawImage(data, 0, 0)
  result = canvas.toDataURL("image/jpeg", quality)
  canvas.remove()
  return result
}
export const ImageDataToBase64 = (data: ImageData, quality = 0.7) => {
  let result = ""
  const canvas = document.createElement("canvas")
  canvas.width = data.width
  canvas.height = data.height
  canvas.getContext("2d")?.putImageData(data, 0, 0)
  result = canvas.toDataURL("image/jpeg", quality)
  canvas.remove()
  return result
}

export const bufferToBase64 = (
  buffer: ArrayBuffer,
  width: number,
  height: number,
  quality = 0.7
) => {
  for (let d = 0; d < height; ++d) {
    for (let e = 0; e < width; ++e) {
      const f = 4 * (d * width + e)
      if (d < height / 2) {
        const g = 4 * ((height - d - 1) * width + e)
        for (let h = 0; 3 > h; ++h) {
          const k = buffer[f + h]
          buffer[f + h] = buffer[g + h]
          buffer[g + h] = k
        }
      }
      buffer[f + 3] = 255
    }
  }
  const array = new Uint8ClampedArray(buffer)
  const imageData = new ImageData(array, width, height)
  return ImageDataToBase64(imageData, quality)
}

export const base64ToLocalImage = (base64Data: string, fileName: string) => {
  fileName = fileName || "screen.jpg"
  if (navigator["msSaveOrOpenBlob"]) {
    fetch(base64Data)
      .then(a => a.blob())
      .then(a => navigator["msSaveOrOpenBlob"](a, fileName))
  } else {
    const ele = document.createElement("a")
    document.body.appendChild(ele)
    ele.style.cssText = "display: none"
    ele.href = base64Data
    ele.download = fileName
    ele.click()
    window.URL.revokeObjectURL(base64Data)
    ele.parentNode?.removeChild(ele)
  }
}
export const bufferToLocalImage = (
  buffer: ArrayBuffer,
  width: number,
  height: number,
  fileName: string,
  quality: number
) => {
  const data = bufferToBase64(buffer, width, height, quality)
  base64ToLocalImage(data, fileName)
}
export const renderTargetToBase64 = (
  webGLRenderer: WebGLRenderer,
  renderTarget: WebGLRenderTarget,
  faceId: number
) => {
  const [width, height] = [renderTarget.width, renderTarget.height]
  const buffer = new Uint8Array(width * height * 4)
  const curRT = webGLRenderer.getRenderTarget()
  webGLRenderer.setRenderTarget(null)
  webGLRenderer.readRenderTargetPixels(
    renderTarget,
    0,
    0,
    width,
    height,
    buffer,
    faceId
  )
  webGLRenderer.setRenderTarget(curRT)
  //@ts-ignore
  return bufferToBase64(buffer, width, height)
}
export const renderTargetToLocalImage = (
  webGLRenderer: WebGLRenderer,
  renderTarget: WebGLRenderTarget,
  fileName: string,
  faceId: number
) => {
  const base64data = renderTargetToBase64(webGLRenderer, renderTarget, faceId)
  base64ToLocalImage(base64data, fileName)
}
export const downloadRenderTarget = (
  webGLRenderer: WebGLRenderer,
  renderTarget: WebGLRenderTarget,
  fileName: string,
  faceId: number
) => {
  renderTargetToLocalImage(webGLRenderer, renderTarget, fileName, faceId)
}
export const downloadCanvas = (
  canvas: HTMLCanvasElement,
  fileName: string,
  quality: number
) => {
  const data = canvas.toDataURL("image/jpeg", quality)
  base64ToLocalImage(data, fileName)
}
export const bufferToFile = (
  data: ArrayBufferView | ArrayBuffer
) => {
  const blob = new Blob([data as BlobPart], { type: "image/jpeg" })
  return new File([blob], "cover.jpg", { type: "image/jpeg" })
}
