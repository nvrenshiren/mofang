import {
  createEditor,
  createToolbar,
  IDomEditor,
  IEditorConfig,
  IToolbarConfig,
  Toolbar
} from "@wangeditor/editor"
//@ts-ignore
import "@wangeditor/editor/dist/css/style.css"
//@ts-ignore
import "@wangeditor/core/dist/css/style.css"
import React, { useCallback, useEffect, useRef } from "react"
interface Props {
  onCreated?: (editor: IDomEditor) => void
  value?: string
  onChange?: (content: string) => void
  editorConfig?: Partial<IEditorConfig>
  toolbarConfig?: Partial<IToolbarConfig>
  mode?: string
  uploadImage?: (res: File) => Promise<string>
  uploadVideo?: (res: File) => Promise<string>
  style?: React.CSSProperties
}
type InsertFnType = (url: string, alt?: string, href?: string) => void
export const Editor = (props: Props) => {
  const {
    onCreated,
    value = "",
    onChange,
    editorConfig = {},
    toolbarConfig = {},
    mode = "default",
    uploadImage,
    uploadVideo,
    style = {}
  } = props
  const editorRef = useRef<IDomEditor | null>(null)
  const toolRef = useRef<Toolbar | null>(null)

  const handleCreated = (editor: IDomEditor) => {
    if (onCreated) onCreated(editor)
  }

  const handleChanged = (editor: IDomEditor) => {
    const content = editor.getHtml()

    if (onChange) onChange(content)
  }
  const handleDestroyed = (editor: IDomEditor) => {
    editorConfig.onDestroyed?.(editor)
  }

  useEffect(() => {
    if (editorRef.current == null) return
    if (value === editorRef.current.getHtml()) return
    try {
      editorRef.current.setHtml(value)
    } catch (error) {
      console.error(error)
    }
  }, [value])
  const customUploadImage = useCallback(
    async (file: File, insertFn: InsertFnType) => {
      if (uploadImage) {
        const data = await uploadImage(file)
        insertFn(data, "", "")
      }
    },
    [uploadImage]
  )
  const customUploadVideo = useCallback(
    async (file: File, insertFn: InsertFnType) => {
      if (uploadVideo) {
        const data = await uploadVideo(file)
        insertFn(data, "", "")
      }
    },
    [uploadVideo]
  )
  const initEditor = useCallback((e: HTMLDivElement) => {
    if (e) {
      editorRef.current = createEditor({
        selector: e,
        config: {
          ...{
            autoFocus: !0,
            placeholder: "请输入内容",
            MENU_CONF: {
              uploadImage: {
                customUpload: customUploadImage
              },
              uploadVideo: {
                customUpload: customUploadVideo
              }
            },
            ...editorConfig
          },
          onCreated: handleCreated,
          onChange: handleChanged,
          onDestroyed: handleDestroyed
        },
        html: value,
        mode
      })
    }
  }, [])
  const initTool = useCallback((e: HTMLDivElement) => {
    if (e) {
      if (editorRef.current) {
        toolRef.current = createToolbar({
          selector: e,
          editor: editorRef.current,
          config: toolbarConfig,
          mode
        })
      } else {
        setTimeout(() => {
          initTool(e)
        }, 0)
      }
    }
  }, [])
  return (
    <div
      style={{
        border: "1px #d9d9d9 solid",
        borderRadius: "6px",
        overflow: "hidden",
        ...style
      }}
    >
      <div style={{ borderBottom: "1px solid #ccc" }} ref={initTool} />
      <div style={{ height: 300 }} ref={initEditor} />
    </div>
  )
}
