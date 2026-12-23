import SparkMD5 from "spark-md5"
class FileCoverMD5 {
  aborted: boolean
  progress: number
  constructor() {
    this.aborted = false
    this.progress = 0
  }
  abort() {
    this.aborted = true
  }
  md5(file: File, md5Fn: (error?: string | null, md5?: string) => void, progressFn?: (progress?: number) => void) {
    let currentChunk = 0
    const blobSlice: File["slice"] = File.prototype.slice || File.prototype["mozSlice"] || File.prototype["webkitSlice"]
    const chunkSize = 2097152
    const chunks = Math.ceil(file.size / chunkSize)
    const spark = new SparkMD5.ArrayBuffer()
    const reader = new FileReader()
    loadNext()
    reader.onloadend = e => {
      spark.append(e.target?.result as ArrayBuffer)
      currentChunk++
      this.progress = currentChunk / chunks
      if (progressFn && typeof progressFn === "function") {
        progressFn(this.progress)
      }
      if (this.aborted) {
        md5Fn("aborted")
        return
      }
      if (currentChunk < chunks) {
        loadNext()
      } else {
        md5Fn(null, spark.end())
      }
    }
    function loadNext() {
      const start = currentChunk * chunkSize
      const end = start + chunkSize >= file.size ? file.size : start + chunkSize
      reader.readAsArrayBuffer(blobSlice.call(file, start, end))
    }
  }
}
export const fileMD5 = () => new FileCoverMD5()
