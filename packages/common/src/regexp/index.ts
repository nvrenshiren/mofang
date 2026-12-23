//匹配中文
export const regxWordZh = /[\u4e00-\u9fa5]/gm
//数字
export const regxOnlyNum = /^\d+$/
//英文
export const regxOnlyEn = /^[a-z]+$/i
//数字和英文
export const regxOnlyNumEn = /^[a-z0-9]+$/i
//数字+英文+下划线
export const regxOnlyNumEnUnline = /^\w+$/
//邮箱
export const regxEmail = /\w+([-+.]\w+)*@\w+([-.]\w+)*\.\w+([-.]\w+)*/
//网址
export const regxUrl = /^https?:\/\/(([a-zA-Z0-9_-])+(\.)?)*(:\d+)?(\/((\.)?(\?)?=?&?[a-zA-Z0-9_-](\?)?)*)*$/i
//座机号码
export const regxCall = /^(0\d{2,3})-?(\d{7,8})$/
export const regxCall2 = /^(0|4)\d{2,3}-?\d{7,8}|1[23456789]\d{9}|\+8[16]\d{1,13}$/
//区号手机号
export const regx86Phone = /^(0|86|17951)?(13[0-9]|15[012356789]|166|17[3678]|18[0-9]|14[57])[0-9]{8}$/
//无区号手机号
export const regxPhone = /^(13[0-9]|15[012356789]|166|17[3678]|18[0-9]|14[57])[0-9]{8}$/
//简易手机号
export const regxSPhone = /^1[23456789]\d{9}$/
//身份证
export const regxIdentity =
  /^(^[1-9]\d{7}((0\d)|(1[0-2]))(([0|1|2]\d)|3[0-1])\d{3}$)|(^[1-9]\d{5}[1-9]\d{3}((0\d)|(1[0-2]))(([0|1|2]\d)|3[0-1])((\d{4})|\d{3}[Xx])$)$/
//邮政编码
export const regxPostCode = /^[1-9]\d{5}(?!\d)$/
export const checkEmail = /\w[-\w.+]*@([A-Za-z0-9][-A-Za-z0-9]+\.)+[A-Za-z]{2,14}/
export const checkPassword =
  /^(?![a-zA-Z]+$)(?![A-Z0-9]+$)(?![A-Z,.:;，。？''""；；‘’“”·、_~!@#%$^&*()<>{}【】|?\/+=-]+$)(?![a-z0-9]+$)(?![a-z,.:;，。？''""；；‘’“”_~!@#%$^&*()<>{}【】|?/+=-]+$)(?![0-9,.:;，。？''""；；‘’“”_~!@#%$^&*()<>{}【】|?/+=-]+$)[a-zA-Z0-9,.:;，。？''""；；‘’“”_~!@#%$^&*()<>{}【】|?/+=-]{8,16}$/

// 字段级校验 map:zod 校验等场景直接用 math + info(错误提示)
export const regexMap = {
  phone: {
    math: /^1[3-9]{1}[0-9]{9}/,
    info: "手机号格式为11位数字"
  },
  password: {
    math: /\w{1,18}/,
    info: "密码由字母或数字组成，长度为1-18位"
  }
}

/** 非空判断:排除 undefined / NaN / null / "" */
export const hasVal = (val: unknown) => {
  return ![undefined, NaN, null, ""].includes(val as never)
}
