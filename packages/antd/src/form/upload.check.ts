import { ImageCropModal } from "../media"
import { AsyncModal } from "../modal"
import { defaultCheck } from "./form.upload"

export type CheckFile = typeof defaultCheck
import { fileCommon } from "@whzhuke/common"

export const CheckFileSize =
  (maxSize?: number): CheckFile =>
  async file => {
    if (maxSize === undefined) {
      return file
    }
    if (file.size < maxSize * Math.pow(1024, 2)) {
      return file
    }
    throw `大小超过${maxSize}M`
  }
export const CheckFileWidth =
  (maxWidth: number): CheckFile =>
  async file => {
    return new Promise((resolve, reject) => {
      if (maxWidth === undefined) {
        resolve(file)
      }
      const img = new Image()
      img.src = fileCommon.objectURLfromFile(file)
      img.onload = () => {
        if (img.width > maxWidth || img.height > maxWidth) {
          reject(`分辨率超过${maxWidth}`)
        }
        resolve(file)
      }
    })
  }
export const CropImage = (): CheckFile => async file => {
  return await AsyncModal({
    content: ImageCropModal,
    params: {
      file
    }
  })
}
