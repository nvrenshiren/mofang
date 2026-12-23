import Axios, {
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig
} from "axios"
import Qs from "qs"
declare global {
  /**
   * 请求拦截,定义config
   */
  function interceptorsRequest(
    value: InternalAxiosRequestConfig
  ): InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig>
  /**
   * 响应拦截
   */
  function interceptorsResponse<T extends object = object>(
    value: AxiosResponse<T>
  ): AxiosResponse<T> | Promise<AxiosResponse<T>>
  interface Window {
    /**
     * 请求拦截,定义config
     */
    interceptorsRequest?: (
      value: InternalAxiosRequestConfig
    ) => InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig>
    /**
     * 响应拦截
     */
    interceptorsResponse?: <T extends object = object>(
      value: AxiosResponse<T>
    ) => AxiosResponse<T> | Promise<AxiosResponse<T>>
  }
}

interface RequestOption<D> extends AxiosRequestConfig {
  url: string
  params?: D
}

function creatAxios(config: AxiosRequestConfig) {
  const defaultConf: AxiosRequestConfig = {
    baseURL: process.env.NODE_ENV === "production" ? "" : "/",
    timeout: 30 * 60 * 1000
  }
  const axiosInstance = Axios.create(Object.assign({}, defaultConf, config))
  axiosInstance.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      if (!!window.interceptorsRequest) {
        return await window.interceptorsRequest(config)
      }

      return config
    }
  )
  axiosInstance.interceptors.response.use(async value => {
    let result: AxiosResponse<any> = Object.assign({}, value)
    if (result.config.responseType === "json") {
      Object.keys(value.data).map(key => {
        result.data[key.toLocaleLowerCase()] = value.data[key]
      })
    }
    if (!!window.interceptorsResponse) {
      return await window.interceptorsResponse(result)
    }
    return result
  })
  return axiosInstance
}

export async function get<R, P = {}>(
  option: RequestOption<P> = {
    url: ""
  }
) {
  try {
    let { url, params = {}, ...config } = option
    let ajax = await creatAxios(config).get<R>(url, {
      params,
      ...config
    })
    return ajax.data
  } catch (error) {
    throw error
  }
}
export async function postJson<R, P = {}>(
  option: RequestOption<P> = {
    url: ""
  }
) {
  try {
    let { url, params = {}, ...config } = option
    let ajax = await creatAxios(config).post<R>(url, params, {
      ...config
    })
    return ajax.data
  } catch (error) {
    throw error
  }
}

export async function patch<R, P = {}>(
  option: RequestOption<P> = {
    url: ""
  }
) {
  try {
    let { url, params = {}, ...config } = option
    config = Object.assign(
      {
        headers: {
          "Access-Control-Allow-Headers":
            "content-type,x-requested-with,Authorization"
        }
      },
      config
    )
    let ajax = await creatAxios(config).patch<R>(url, {
      ...params,
      ...config
    })
    return ajax.data
  } catch (error) {
    throw error
  }
}

export async function put<R, P = {}>(
  option: RequestOption<P> = {
    url: ""
  }
) {
  try {
    let { url, params = {}, ...config } = option
    let ajax = await creatAxios(config).put<R>(url, params, {
      ...config
    })
    return ajax.data
  } catch (error) {
    throw error
  }
}
export async function del<R, P = {}>(
  option: RequestOption<P> = {
    url: ""
  }
) {
  try {
    let { url, params = {}, ...config } = option
    let ajax = await creatAxios(config).delete<R>(url, {
      params,
      ...config
    })
    return ajax.data
  } catch (error) {
    throw error
  }
}
export async function delJSON<R, P = {}>(
  option: RequestOption<P> = {
    url: ""
  }
) {
  try {
    let { url, params = {}, ...config } = option
    let ajax = await creatAxios(config).delete<R>(url, {
      data: params,
      ...config
    })
    return ajax.data
  } catch (error) {
    throw error
  }
}

export async function post<R, P = {}>(
  option: RequestOption<P> = {
    url: ""
  }
) {
  try {
    let { url, params = {}, ...config } = option
    config = Object.assign(
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8"
        }
      },
      config
    )
    if (!config.headers?.["Content-Type"].includes("multipart")) {
      config.transformRequest = [data => !!data && Qs.stringify(data)]
    }
    let ajax = await creatAxios(config).post<R>(url, params, {
      ...config
    })
    return ajax.data
  } catch (error) {
    throw error
  }
}

export async function postBinary<R, P = {}>(
  option: RequestOption<P> = {
    url: ""
  }
) {
  try {
    let { url, params = {}, ...config } = option
    config = Object.assign(
      {
        headers: {
          "Content-Type": "application/binary;",
          Accept: "application/json;"
        }
      },
      config
    )
    let ajax = await creatAxios(config).post<R>(url, params, {
      ...config
    })
    return ajax.data
  } catch (error) {
    throw error
  }
}
