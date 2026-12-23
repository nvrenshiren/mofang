import {
  CascaderAutoProps,
  CascaderProps,
  CheckboxProps,
  ColorPickerProps,
  DatePickerProps,
  FormItemProps,
  InputNumberProps,
  InputProps,
  MentionsProps,
  RateProps,
  SegmentedProps,
  SelectProps,
  TimePickerProps,
  TreeSelectProps
} from "antd"

import {
  RadioGroupProps,
  RadioProps,
  SliderSingleProps,
  SwitchProps
} from "antd"
import { RangePickerProps } from "antd/es/date-picker/index"
import { TextAreaProps } from "antd/es/input/index"
import { SliderRangeProps } from "antd/es/slider/index"
import React from "react"
import { FromTreeProps } from "./form.tree"
import { CheckboxGroupProps } from "antd/es/checkbox"
import { PasswordProps } from "antd/es/input"

export interface SearchProps extends InputProps {
  inputPrefixCls?: string
  onSearch?: (
    value: string,
    event?:
      | React.ChangeEvent<HTMLInputElement>
      | React.MouseEvent<HTMLElement>
      | React.KeyboardEvent<HTMLInputElement>,
    info?: {
      source?: "clear" | "input"
    }
  ) => void
  enterButton?: React.ReactNode
  loading?: boolean
}

interface FieldBase {
  formItemConfig?: FormItemProps
}

interface AsyncConfig<T = {}> {
  asyncConfig?: { [P in keyof T]?: () => Promise<T[P]> }
}

type FieldSelectItem = FieldBase &
  AsyncConfig<SelectProps> & {
    fieldType: "select"
    config?: SelectProps
  }
type FieldSegmentedItem = FieldBase &
  AsyncConfig<SegmentedProps> & {
    fieldType: "segmented"
    config?: SegmentedProps
  }
type FieldInputItem = FieldBase &
  AsyncConfig<InputProps> & {
    fieldType: "input"

    config?: InputProps
  }
type FieldInputSearchItem = FieldBase &
  AsyncConfig<SearchProps> & {
    fieldType: "inputSearch"

    config?: SearchProps
  }
type FieldInputPasswordItem = FieldBase &
  AsyncConfig<PasswordProps> & {
    fieldType: "inputPassword"

    config?: PasswordProps
  }
type FieldTextAreaItem = FieldBase &
  AsyncConfig<TextAreaProps> & {
    fieldType: "textArea"

    config?: TextAreaProps
  }
type FieldInputNumberItem = FieldBase &
  AsyncConfig<InputNumberProps> & {
    fieldType: "number"

    config?: InputNumberProps
  }
type FieldDateItem = FieldBase &
  AsyncConfig<DatePickerProps> & {
    fieldType: "date"
    config?: DatePickerProps
  }
type FieldTreeSelectItem = FieldBase &
  AsyncConfig<TreeSelectProps> & {
    fieldType: "treeSelect"
    config?: TreeSelectProps
  }
type FieldTreeItem = FieldBase &
  AsyncConfig<FromTreeProps> & {
    fieldType: "tree"
    config?: FromTreeProps
  }
type FieldCascaderItem = FieldBase &
  AsyncConfig<CascaderAutoProps> & {
    fieldType: "cascader"
    config?: CascaderAutoProps
  }
type FieldRangeDateItem = FieldBase &
  AsyncConfig<RangePickerProps> & {
    fieldType: "rangeDate"
    config?: RangePickerProps
  }
type FieldSwitchItem = FieldBase &
  AsyncConfig<SwitchProps> & {
    fieldType: "switch"
    config?: SwitchProps
  }
type FieldSliderItem = FieldBase &
  AsyncConfig<SliderSingleProps | SliderRangeProps> & {
    fieldType: "slider"
    config?: SliderSingleProps | SliderRangeProps
  }
type FieldRadioItem = FieldBase &
  AsyncConfig<RadioProps> & {
    fieldType: "radio"
    config?: RadioProps
  }
type FieldRadioGroupItem = FieldBase &
  AsyncConfig<RadioGroupProps> & {
    fieldType: "radioGroup"
    config?: RadioGroupProps
  }

type FieldCheckboxItem = FieldBase &
  AsyncConfig<CheckboxProps> & {
    fieldType: "checkbox"
    config?: CheckboxProps
  }

type FieldCheckboxGroupItem = FieldBase &
  AsyncConfig<CheckboxGroupProps> & {
    fieldType: "checkboxGroup"
    config?: CheckboxGroupProps
  }
type FieldColorPickerItem = FieldBase &
  AsyncConfig<ColorPickerProps> & {
    fieldType: "color"
    config?: ColorPickerProps
  }
type FieldTimePickerItem = FieldBase &
  AsyncConfig<TimePickerProps> & {
    fieldType: "time"
    config?: TimePickerProps
  }
type FieldRateItem = FieldBase &
  AsyncConfig<RateProps> & {
    fieldType: "rate"
    config?: RateProps
  }
type FieldMentionsItem = FieldBase &
  AsyncConfig<MentionsProps> & {
    fieldType: "mentions"
    config?: MentionsProps
  }
type FieldDiyItem = FieldBase &
  AsyncConfig<any> & {
    fieldType: "diy"
    component: React.ReactElement
    config?: any
  }
type FieldUIItem = FieldBase &
  AsyncConfig<any> & {
    fieldType: "ui"
    children: FieldItem[]
    config?: any
  }

export type FieldItem =
  | FieldCheckboxItem
  | FieldCheckboxGroupItem
  | FieldColorPickerItem
  | FieldTimePickerItem
  | FieldRateItem
  | FieldDiyItem
  | FieldRadioGroupItem
  | FieldRadioItem
  | FieldSliderItem
  | FieldSelectItem
  | FieldRangeDateItem
  | FieldCascaderItem
  | FieldTreeItem
  | FieldTreeSelectItem
  | FieldDateItem
  | FieldInputNumberItem
  | FieldInputSearchItem
  | FieldTextAreaItem
  | FieldInputItem
  | FieldSwitchItem
  | FieldInputPasswordItem
  | FieldUIItem
  | FieldMentionsItem
  | FieldSegmentedItem
