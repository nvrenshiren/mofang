import { fileCommon, functionCommon } from "@whzhuke/common"
import { Button, Space, Image, Card, Row, Col } from "antd"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { AsyncModal, ModalRef } from "../modal"
import { CloseOutlined } from "@ant-design/icons"

interface Props {
  assetKey?: HOSTKey
  video?: string | File
  value?: string
  onChange?: Function
  upLoadImage: (img: File) => Promise<string>
  title?: string
  title2?: string
  title3?: string
  title4?: string
  title5?: string
}

export const VideoCapuer: React.FC<Props> = props => {
  const {
    video,
    value = "",
    onChange,
    upLoadImage,
    assetKey = "api",
    title,
    title2,
    title3,
    title4,
    title5
  } = props
  const videoUrl = useMemo(() => {
    if (typeof video === "object") {
      return fileCommon.objectURLfromFile(video)
    } else {
      return video
    }
  }, [video])
  const [url, setUrl] = useState("")
  useEffect(() => {
    if (url !== value) {
      setUrl(value)
    }
  }, [value])
  useEffect(() => {
    onChange?.(url)
  }, [url])
  const openModal = useCallback(async () => {
    try {
      const data = await AsyncModal<{
        url: string
        file: File
      }>({
        content: CapuerModal,
        params: { video: videoUrl, title, title2, title3, title4, title5 }
      })
      const url = await upLoadImage(data.file)
      setUrl(url)
    } catch (error) {}
  }, [videoUrl])
  const clearUrl = useCallback(() => {
    setUrl("")
  }, [])
  return url ? (
    <Space orientation="horizontal" align="center" size={2}>
      <Image
        width={200}
        preview={{
          imageRender: () => <video width="100%" controls src={videoUrl} />,
          actionsRender: () => null
        }}
        src={functionCommon.replaceHost(url, assetKey)}
      />
      <Button onClick={clearUrl}>重置</Button>
    </Space>
  ) : (
    <Button disabled={!video} onClick={openModal}>
      获取视频封面
    </Button>
  )
}

interface CapuerModalProps {
  video: string
  title?: string
  title2?: string
  title3?: string
  title4?: string
  title5?: string
}

export const CapuerModal: React.FC<
  CapuerModalProps &
    ModalRef<{
      url: string
      file: File
    }>
> = props => {
  const {
    video,
    resolve,
    reject,
    modalRef,
    title,
    title2,
    title3,
    title4,
    title5
  } = props
  const [url, setUrl] = useState("")
  const [file, setFile] = useState<File>()
  const closeModal = useCallback(() => {
    reject?.()
    modalRef.current?.destroy()
  }, [])
  const videoRef = useRef<HTMLVideoElement>(null)

  const coverVideo = useCallback(() => {
    console.log("ppppppp")
    const canvas = document.createElement("canvas")
    const { videoWidth, videoHeight } = videoRef.current!
    canvas.width = videoWidth
    canvas.height = videoHeight
    const context = canvas.getContext("2d")
    context?.drawImage(videoRef.current!, 0, 0, videoWidth, videoHeight)
    canvas.toBlob(bolb => {
      if (bolb) {
        setFile(new File([bolb], "videoThum.png", { type: "image/png" }))
        setUrl(fileCommon.objectURLfromFile(bolb))
      }
    }, "image/png")
  }, [video])
  const finish = () => {
    resolve?.({
      url,
      file: file!
    })
    modalRef.current?.destroy()
  }

  return (
    <Card
      title={title}
      style={{ width: 720 }}
      extra={
        <Button size="small" type="text" onClick={closeModal}>
          <CloseOutlined />
        </Button>
      }
    >
      <Row gutter={24}>
        <Col span={14}>
          <div style={{ fontSize: "16px", paddingBottom: "12px" }}>
            {title2}
          </div>
          <video
            style={{ maxWidth: "100%", maxHeight: "100%" }}
            crossOrigin="anonymous"
            ref={videoRef}
            src={video}
            muted
            controls
            controlsList="nodownload nofullscreen"
            disablePictureInPicture
            disableRemotePlayback
            preload="auto"
          />
          <div>
            <Button
              style={{ width: "100%" }}
              type="default"
              size="large"
              onClick={coverVideo}
            >
              {title3}
            </Button>
          </div>
        </Col>
        <Col span={10}>
          <div style={{ fontSize: "16px", paddingBottom: "12px" }}>
            {title4}
          </div>
          <img src={url} style={{ width: "100%", maxHeight: "100%" }} />
          <div style={{ position: "absolute", bottom: 0, left: 12, right: 12 }}>
            <Button
              style={{ width: "100%" }}
              type="primary"
              size="large"
              onClick={finish}
            >
              {title5}
            </Button>
          </div>
        </Col>
      </Row>
    </Card>
  )
}
