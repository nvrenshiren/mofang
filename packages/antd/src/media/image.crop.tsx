import { CloseOutlined } from "@ant-design/icons"
import { Button, Card, Col, Form, Input, Row, Space, Switch } from "antd"
import { RcFile } from "antd/lib/upload"
import Cropper from "cropperjs"
import React, { useCallback, useMemo, useRef } from "react"

import { fileCommon } from "@whzhuke/common"
import { useForm } from "antd/lib/form/Form"
import "cropperjs/dist/cropper.css"
import { ModalRef } from "../modal"

interface Props {
  file: RcFile
}
export const ImageCropModal: React.FC<Props & ModalRef<RcFile>> = props => {
  const { file, resolve, reject, modalRef } = props

  const fileRead = useMemo(() => {
    return fileCommon.objectURLfromFile(file)
  }, [file])
  const closeModal = useCallback(() => {
    reject?.()
    modalRef.current?.destroy()
  }, [])
  const imageRef = useRef<HTMLImageElement | null>(null)
  const cropperRef = useRef<Cropper | null>(null)
  const initImage = useCallback((ref: HTMLImageElement | null) => {
    if (ref) {
      imageRef.current = ref
      cropperRef.current = new Cropper(imageRef.current, {
        viewMode: 1,
        crop(event) {
          const { detail } = event
          form.setFields([
            { name: "width", value: detail.width },
            { name: "height", value: detail.height }
          ])
        }
      })
    }
  }, [])

  const [form] = useForm()
  const onValuesChange = useCallback(data => {
    if ("ratio" in data) {
      const { naturalHeight, naturalWidth } = imageRef.current!
      cropperRef.current?.setAspectRatio(naturalWidth / naturalHeight)
    }
  }, [])
  const resetCrop = useCallback(() => {
    cropperRef.current?.reset()
  }, [])
  const saveFile = useCallback(() => {
    cropperRef.current?.getCroppedCanvas().toBlob(blob => {
      const { type, name, uid } = file
      const newFile = new File([blob!], name, { type })
      newFile["uid"] = uid
      resolve?.(newFile as RcFile)
      modalRef.current?.destroy()
    })
  }, [])
  return (
    <Card
      style={{ width: 600 }}
      title={"图片裁剪"}
      extra={
        <Button size="small" type="text" onClick={closeModal}>
          <CloseOutlined />
        </Button>
      }
    >
      <Row id="ImageCropModal" gutter={[0, 16]}>
        <Col span={24}>
          <img style={{ maxWidth: "100%" }} ref={initImage} src={fileRead} />
        </Col>
        <Col span={24}>
          <Form form={form} layout="inline" onValuesChange={onValuesChange} autoComplete="off">
            <Form.Item label="比例" name="ratio" valuePropName="checked">
              <Switch checkedChildren="锁定" unCheckedChildren="释放" />
            </Form.Item>
            <Form.Item label="尺寸">
              <Space.Compact>
                <Form.Item noStyle name="width">
                  <Input disabled style={{ width: "30%" }} />
                </Form.Item>
                <Form.Item noStyle name="height">
                  <Input disabled style={{ width: "30%" }} />
                </Form.Item>
              </Space.Compact>
            </Form.Item>
          </Form>
        </Col>
        <Col span={24}>
          <Row justify="end">
            <Col>
              <Button type="text" onClick={closeModal}>
                取消
              </Button>
            </Col>
            <Col>
              <Button type="link" onClick={resetCrop}>
                重置
              </Button>
            </Col>
            <Col>
              <Button type="primary" onClick={saveFile}>
                保存
              </Button>
            </Col>
          </Row>
        </Col>
      </Row>
    </Card>
  )
}
