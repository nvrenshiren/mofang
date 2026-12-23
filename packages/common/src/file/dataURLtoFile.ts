export function dataURLtoFile(baseUrl: string, fileName?: string) {
  const checkData = baseUrl.split(",")
  if (checkData.length) {
    const type = checkData[0].match(/:(.*?);/)?.[1]
    const bstr = atob(checkData[1])
    let len = bstr.length
    const u8arr = new Uint8Array(len)
    while (len--) {
      u8arr[len] = bstr.charCodeAt(len)
    }
    if (fileName) {
      return new File([u8arr], fileName, { type })
    } else {
      return new Blob([u8arr], { type })
    }
  } else {
    return null
  }
}
