export default (paramString: string, key: string) => {
  return decodeURIComponent(
    paramString.replace(new RegExp("^(?:.*[&\\?]" + encodeURIComponent(key).replace(/[\.\+\*]/g, "\\$&") + "(?:\\=([^&]*))?)?.*$", "i"), "$1")
  )
}
