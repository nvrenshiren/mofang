import { PlusOutlined } from "@ant-design/icons"
import { fileCommon, functionCommon } from "@whzhuke/common"
import {
  Space,
  Typography,
  Upload,
  UploadFile,
  UploadProps,
  message
} from "antd"
import { UploadRef } from "antd/es/upload/Upload"
import { RcFile, UploadChangeParam } from "antd/lib/upload"
import React, { useCallback, useMemo, useRef, useState } from "react"
import { AnyObject } from "../list"
import { ModalCustom } from "../modal"
import { BaseRes } from "@whzhuke/interface"
const language = localStorage.getItem("umi_locale") || "zh-CN"
const uploadText = {
  "zh-CN": "上传",
  "en-US": "Upload"
}
export const FileExtMeta = {
  image: [
    ".webp",
    ".svg",
    ".png",
    ".gif",
    ".jpg",
    ".jpeg",
    ".jfif",
    ".bmp",
    ".dpg"
  ],
  thumbnail: [".jpg", ".jpeg", ".png"],
  video: [".mp4", ".3gp", ".mkv", ".rm", ".wmv", ".avi"],
  audio: [".mp3", ".wav", ".wma", ".ogg"],
  zip: [".zip", ".rar", ".7z", ".ios"],
  gif: [".gif"],
  css: [".css"],
  excel: [".xlsx", ".xls"],
  hdr: [".hdr"],
  glb: [".glb", ".obj", ".fbx", ".stl", ".gltf", ".dae", ".3ds", ".data"],
  pdf: [".pdf"],
  doc: [".doc", ".docx"],
  mix: [".xlsx", ".xls", ".doc", ".docx"],
  downloadFile: [
    ".xlsx",
    ".xls",
    ".doc",
    ".docx",
    ".zip",
    ".rar",
    ".pdf",
    ".exe"
  ]
}

export const checkUrlType = (url: string) => {
  const ext = url.substring(url.lastIndexOf("."))
  return (
    Object.keys(FileExtMeta).find(key =>
      (FileExtMeta[key] as string[]).includes(ext)
    ) || "image"
  )
}

export const defaultCheck = async (
  file: RcFile,
  props?: FormUploadProps<any, any>
) => {
  if (props?.allowFile === undefined || !props?.allowFile) {
    return file
  } else {
    const checkTypeList = FileExtMeta[props.allowFile]

    if (!checkTypeList.some(type => file.name.toLowerCase().includes(type))) {
      throw "暂不支持该类型"
    }
    return file
  }
}

const checkUpload = async (
  file: RcFile,
  props: Parameters<FormUploadType>[0]
) => {
  try {
    const taskList = [defaultCheck, ...(props.asyncTask || [])]
    let result = file
    for (let index = 0; index < taskList.length; index++) {
      result = await taskList[index].apply(this, [result, props])
    }
    return result
  } catch (error) {
    throw error
  }
}

type GetUploadProps = Required<UploadProps>

interface UploadParams {
  file: RcFile | Blob
  [key: string]: any
}
type UploadApi<P, T> = (apiParams: P) => Promise<BaseRes<T | undefined>>
export interface FormUploadProps<P, T> extends Omit<
  UploadProps<T>,
  "onChange"
> {
  getFileList?: (fileList?: UploadFile[]) => void
  isUploading?: (v: boolean, file: UploadFile) => void
  asyncTask?: Array<typeof defaultCheck>
  withChunk?: boolean
  chunkSize?: number //分片包大小,以M为单位,不传默认为2M
  apiParams?: Partial<Omit<P, "file">> | any
  apiService?: UploadApi<P, T>
  allowFile?: keyof typeof FileExtMeta
  value?: File | RcFile[] | string | string[]
  resKey?: Array<keyof T> | keyof T
  assetKey?: HOSTKey
  onChange?: (v: any[]) => void
  onGetValue?: (v: any) => void // 拿接口返回的值
}

export type FormUploadType = <P extends AnyObject, T extends AnyObject>(
  props: FormUploadProps<P, T>
) => React.ReactElement

export const FormUpload: FormUploadType = props => {
  const {
    getFileList,
    isUploading,
    listType = "picture-card",
    resKey = "fileSaveUrl",
    asyncTask,
    apiService,
    withChunk = false,
    chunkSize = 5,
    maxCount = 1,
    allowFile,
    onRemove: propsOnRemove,
    onChange: propsOnChange,
    children,
    apiParams = {},
    value = [],
    assetKey = "public",
    onGetValue,
    ...antdConfig
  } = props

  const customRequest = useCallback<GetUploadProps["customRequest"]>(
    async options => {
      const { onSuccess, onError, onProgress, file } = options
      if (apiService) {
        const params = await buildParams(file as RcFile)
        let res: Awaited<ReturnType<UploadApi<any, any>>> | null = null
        let success = 0
        try {
          for (const item of params) {
            //@ts-ignore
            res = await apiService(item)
            onProgress?.(
              Object.create({
                percent: Math.floor((++success / params.length) * 100)
              })
            )
          }
          if (res?.code === 200) {
            onGetValue?.(res.data)
            let result: any
            if (typeof resKey === "string") {
              result = res?.data[resKey]
            }
            if (Array.isArray(resKey)) {
              if (resKey.length) {
                result = resKey.reduce((prev, current) => {
                  return prev[current] !== undefined ? prev[current] : prev
                }, res?.data)
              } else {
                result = res?.data
              }
            }

            onSuccess?.(result)
          } else {
            onError?.(new Error(res?.message || "未知错误"))
          }
        } catch (error) {
          onError?.(new Error((error as Error)?.message || "上传失败") as never)
        }
      } else {
        onSuccess?.(file)
      }
    },
    [resKey, apiService]
  )
  const buildParams = useCallback(
    (file: RcFile) => {
      return new Promise<UploadParams[]>(async (resolve, reject) => {
        const { name: filename, size: totalFileSize } = file
        const [, ext] = filename.split(".")
        const now = Date.now()
        const partSize = withChunk
          ? chunkSize * Math.pow(1024, 2)
          : totalFileSize
        const totalParts = withChunk ? Math.ceil(totalFileSize / partSize) : 1

        if (!withChunk) resolve([{ file, ...apiParams }])
        fileCommon.fileMD5().md5(file, (error, md5) => {
          if (!!error) {
            reject(error)
          } else {
            resolve(
              new Array(totalParts).fill("0").map((v, partIndex) => ({
                file: withChunk
                  ? file.slice(partIndex * partSize, (partIndex + 1) * partSize)
                  : file,
                uuid: md5,
                partIndex,
                withChunk,
                partSize,
                totalParts,
                totalFileSize,
                filename,
                ...apiParams
              }))
            )
          }
        })
      })
    },
    [withChunk, chunkSize, apiParams]
  )
  const beforeUpload = useCallback<GetUploadProps["beforeUpload"]>(
    async (file: RcFile) => {
      try {
        return await checkUpload(file, props)
      } catch (error) {
        if (error != undefined) {
          message.error(String(error))
        }
        return Upload.LIST_IGNORE
      }
    },
    [props.allowFile]
  )
  const isImageUrl = useCallback<GetUploadProps["isImageUrl"]>(file => {
    return !!file.type?.match("image") || false
  }, [])
  const onRemove = useCallback<GetUploadProps["onRemove"]>(file => {
    propsOnRemove?.(file)
  }, [])
  const recordFile = useRef(new Map<string, UploadFile<string>>())
  const [uploading, setUploading] = useState(false)
  const onChange = useCallback<GetUploadProps["onChange"]>(
    (data: UploadChangeParam<UploadFile<any>>) => {
      getFileList?.(data.fileList)
      if (
        !data.fileList.length ||
        !data.fileList.some(m => m.status !== "done")
      ) {
        setUploading(!1)
        isUploading?.(!1, data.file)
        if (!!apiService) {
          data.fileList.forEach(item => {
            if (!recordFile.current.has(item.response!)) {
              recordFile.current.set(item.response!, item)
            }
          })
        }
        const vals = data.fileList.map(item => {
          return item.response!
        })
        propsOnChange?.(vals)
      } else {
        setUploading(!0)
        isUploading?.(!0, data.file)
      }
    },
    [apiService]
  )
  const FileList = useMemo((): Array<UploadFile> => {
    if (!value) return []
    const withVal =
      typeof value === "object" && !(value instanceof File) ? value : [value]

    return (withVal.filter(m => !(m instanceof File)) as string[])
      .map((val: string) => {
        if (recordFile.current.has(val)) {
          return recordFile.current.get(val)!
        }
        return {
          name: val.split("/").reverse()[0],
          percent: 100,
          response: val,
          thumbUrl: functionCommon.replaceHost(val, assetKey),
          type: checkUrlType(val),
          size: 0,
          uid: val.split("/").reverse()[0],
          status: "done"
        }
      })
  }, [value])

  const valNumber = useMemo(() => {
    if (!value) return 0
    return typeof value === "object" && !(value instanceof File)
      ? value.length
      : 1
  }, [value])
  const onPreview = useCallback<GetUploadProps["onPreview"]>(
    (file: UploadFile<string | RcFile>) => {
      if (file.status === "done") {
        const url =
          typeof file.response === "string"
            ? file.response.match("http")
              ? file.response
              : functionCommon.replaceHost(file.response!, assetKey)
            : fileCommon.objectURLfromFile(file.response!)
        if (!!file.type?.match("pdf")) {
          return window.open(
            functionCommon.replaceHost(
              "/pdf/web/viewer.html?file=" + file.response,
              assetKey
            ),
            "_blank"
          )
        }
        if (!!file.type?.match("image")) {
          return ModalCustom({
            content: () => <img src={url} width={800} />,
            maskClosable: true
          })
        }
        if (!!file.type?.match("video")) {
          return ModalCustom({
            content: () => <video controls src={url} width={800} />,
            maskClosable: true
          })
        }
        if (!!file.type?.match("audio")) {
          return ModalCustom({
            content: () => <audio src={url} controls />,
            maskClosable: true
          })
        }
        return window.open(url, "_blank")
      }
    },
    []
  )
  const ref = useRef<UploadRef>(null)

  return (
    <Upload
      ref={ref}
      maxCount={maxCount}
      listType={listType}
      defaultFileList={FileList}
      onChange={onChange}
      onRemove={onRemove}
      onPreview={onPreview}
      isImageUrl={isImageUrl}
      multiple={maxCount > 1}
      customRequest={customRequest}
      beforeUpload={beforeUpload}
      {...antdConfig}
    >
      {apiService
        ? valNumber < maxCount && !uploading
          ? children || (
              <Space orientation="vertical">
                <PlusOutlined />
                <Typography.Text>{uploadText[language]}</Typography.Text>
              </Space>
            )
          : undefined
        : (ref.current?.fileList.length || 0) < maxCount && !uploading
          ? children || (
              <Space orientation="vertical">
                <PlusOutlined />
                <Typography.Text>{uploadText[language]}</Typography.Text>
              </Space>
            )
          : undefined}
    </Upload>
  )
}
