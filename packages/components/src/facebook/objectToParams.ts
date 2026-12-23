export default (params: object) =>
  "?" +
  Object.keys(params)
    .map(param => `${param}=${encodeURIComponent(params[param])}`)
    .join("&")
