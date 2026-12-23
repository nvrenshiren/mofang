type Browser = "ie" | "opera" | "safari" | "chrome" | "firefox"
export const checkBrowser = (type: Browser): boolean => {
  const ua = navigator.userAgent.toLowerCase()
  const info: {
    [key in Browser]: boolean
  } = {
    ie: /msie/.test(ua) && !/opera/.test(ua),
    opera: /opera/.test(ua),
    safari: /version.*safari/.test(ua),
    chrome: /chrome/.test(ua),
    firefox: /gecko/.test(ua) && !/webkit/.test(ua)
  }
  return info[type] || false
}
export const requestFullscreen = (e = window.top!.document.body): Promise<void> => {
  return e["requestFullscreen"]
    ? e["requestFullscreen"]({ navigationUI: "hide" })
    : e["mozRequestFullScreen"]
    ? e["mozRequestFullScreen"]({ navigationUI: "hide" })
    : e["webkitRequestFullscreen"]
    ? e["webkitRequestFullscreen"]({ navigationUI: "hide" })
    : e["msRequestFullscreen"] && e["msRequestFullscreen"]({ navigationUI: "hide" })
}
export const exitFullscreen = (): Promise<void> => {
  const doc = window.top!.document
  if (!!doc.fullscreenEnabled) {
    return doc.exitFullscreen
      ? doc.exitFullscreen()
      : doc["mozCancelFullScreen"]
      ? doc["mozCancelFullScreen"]()
      : doc["webkitExitFullscreen"]
      ? doc["webkitExitFullscreen"]()
      : doc["msExitFullscreen"] && doc["msExitFullscreen"]()
  } else {
    return Promise.resolve(void 0)
  }
}
export const browser = () => {
  const userAgent = navigator.userAgent
  return {
    trident: userAgent.indexOf("Trident") > -1, //IE内核
    presto: userAgent.indexOf("Presto") > -1, //opera内核
    webKit: userAgent.indexOf("AppleWebKit") > -1, //苹果、谷歌内核
    gecko: userAgent.indexOf("Gecko") > -1 && userAgent.indexOf("KHTML") == -1, //火狐内核
    mobile: !!userAgent.match(/AppleWebKit.*Mobile.*/), //是否为移动终端
    ios: !!userAgent.match(/\(i[^;]+;( U;)? CPU.+Mac OS X/), //ios终端
    Safari: !!userAgent.match(/\(i[^;]+;( U;)? CPU.+Mac OS X/) && userAgent.indexOf("Safari") > -1, //Safari 浏览器
    android: userAgent.indexOf("Android") > -1 || userAgent.indexOf("Adr") > -1, //android终端
    iPhone: userAgent.indexOf("iPhone") > -1, //是否为iPhone或者QQHD浏览器
    iPad: userAgent.indexOf("iPad") > -1, //是否iPad
    webApp: userAgent.indexOf("Safari") == -1, //是否web应该程序，没有头部与底部
    weixin: userAgent.indexOf("MicroMessenger") > -1, //是否微信 （2015-01-22新增）
    qq: !!userAgent.match(/\sQQ/i) //是否QQ
  }
}

// 是否全屏
export const isFullscreenForNoScroll = () => {
  var explorer = window.navigator.userAgent.toLowerCase()
  if (explorer.indexOf("chrome") > 0) {
    //webkit
    if (document.body.scrollHeight === window.screen.height && document.body.scrollWidth === window.screen.width) {
      return true
    } else {
      return false
    }
  } else {
    //IE 9+  fireFox
    if (window.outerHeight === window.screen.height && window.outerWidth === window.screen.width) {
      return true
    } else {
      return false
    }
  }
}
