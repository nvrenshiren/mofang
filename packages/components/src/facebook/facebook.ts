import React from "react"
import decodeParamForKey from "./decodeParam"
import getParamsFromObject from "./objectToParams"
import { functionCommon } from "@whzhuke/common"

declare global {
  interface Window {
    FB: any
    fbAsyncInit: Function
  }
}
export interface ReactFacebookFailureResponse {
  status?: string | undefined
}

export interface ReactFacebookLoginInfo {
  id: string
  userID: string
  accessToken: string
  name?: string | undefined
  email?: string | undefined
  picture?:
    | {
        data: {
          height?: number | undefined
          is_silhouette?: boolean | undefined
          url?: string | undefined
          width?: number | undefined
        }
      }
    | undefined
}
export interface RenderProps {
  onClick: (e?: any) => void
  isDisabled: boolean
  isProcessing: boolean
  isSdkLoaded: boolean
}
interface Props {
  isDisabled?: boolean
  callback: Function
  appId: string
  xfbml?: boolean
  cookie?: boolean
  authType?: string
  scope?: string
  state?: string
  responseType?: string
  returnScopes?: boolean
  redirectUri?: string
  autoLoad?: boolean
  disableMobileRedirect?: boolean
  isMobile?: boolean
  fields?: string
  version?: string
  language?: string
  onClick?: Function
  onFailure?: Function
  render?: (renderProps: RenderProps) => React.ReactElement | number | string
}
export class FacebookLogin extends React.Component<Props> {
  static defaultProps = {
    redirectUri: typeof window !== "undefined" ? window.location.href : "/",
    scope: "public_profile,email",
    returnScopes: false,
    xfbml: false,
    cookie: false,
    authType: "",
    fields: "name",
    version: "3.1",
    language: "en_US",
    disableMobileRedirect: false,
    isMobile: functionCommon.browser().mobile,
    onFailure: null,
    state: "facebookdirect",
    responseType: "code"
  }
  state = {
    isSdkLoaded: false,
    isProcessing: false
  }
  _isMounted: boolean = false

  componentDidMount() {
    this._isMounted = true
    if (document.getElementById("facebook-jssdk")) {
      this.sdkLoaded()
      return
    }
    this.setFbAsyncInit()
    this.loadSdkAsynchronously()
    let fbRoot = document.getElementById("fb-root")
    if (!fbRoot) {
      fbRoot = document.createElement("div")
      fbRoot.id = "fb-root"
      document.body.appendChild(fbRoot)
    }
  }

  static getDerivedStateFromProps(nextProps, prevState) {
    if (prevState.isSdkLoaded && nextProps.autoLoad && !prevState.autoLoad) {
      return { signedIn: nextProps.signedIn, autoLoad: nextProps.autoLoad }
    }
    return null
  }

  componentDidUpdate(prevProps) {
    if (this.state.isSdkLoaded && this.props.autoLoad && !prevProps.autoLoad) {
      window.FB.getLoginStatus(this.checkLoginAfterRefresh)
    }
  }

  componentWillUnmount() {
    this._isMounted = false
  }

  setStateIfMounted(state) {
    if (this._isMounted) {
      this.setState(state)
    }
  }

  setFbAsyncInit() {
    const { appId, xfbml, cookie, version, autoLoad } = this.props
    window.fbAsyncInit = () => {
      window.FB.init({
        version: `v${version}`,
        appId,
        xfbml,
        cookie
      })
      this.setStateIfMounted({ isSdkLoaded: true })
      if (autoLoad || this.isRedirectedFromFb()) {
        window.FB.getLoginStatus(this.checkLoginAfterRefresh)
      }
    }
  }

  isRedirectedFromFb() {
    const params = window.location.search
    return decodeParamForKey(params, "state") === "facebookdirect" && (decodeParamForKey(params, "code") || decodeParamForKey(params, "granted_scopes"))
  }

  sdkLoaded() {
    this.setState({ isSdkLoaded: true })
  }

  loadSdkAsynchronously() {
    initFacebookSDK(this.props)
  }

  responseApi = authResponse => {
    window.FB.api("/me", { locale: this.props.language, fields: this.props.fields }, me => {
      Object.assign(me, authResponse)
      this.props.callback(me)
    })
  }

  checkLoginState = response => {
    this.setStateIfMounted({ isProcessing: false })
    if (response.authResponse) {
      this.responseApi(response.authResponse)
    } else {
      if (this.props.onFailure) {
        this.props.onFailure({ status: response.status })
      } else {
        this.props.callback({ status: response.status })
      }
    }
  }

  checkLoginAfterRefresh = response => {
    if (response.status === "connected") {
      this.checkLoginState(response)
    } else {
      window.FB.login(loginResponse => this.checkLoginState(loginResponse), true)
    }
  }

  click = e => {
    if (!this.state.isSdkLoaded || this.state.isProcessing || this.props.isDisabled) {
      return
    }
    this.setState({ isProcessing: true })
    const { scope, appId, onClick, returnScopes, responseType, redirectUri, disableMobileRedirect, authType, state } = this.props

    if (typeof onClick === "function") {
      onClick(e)
      if (e.defaultPrevented) {
        this.setState({ isProcessing: false })
        return
      }
    }

    const params = {
      client_id: appId,
      redirect_uri: redirectUri,
      state,
      return_scopes: returnScopes,
      scope,
      response_type: responseType,
      auth_type: authType
    }

    if (this.props.isMobile && !disableMobileRedirect) {
      window.location.href = `https://www.facebook.com/dialog/oauth${getParamsFromObject(params)}`
    } else {
      if (!window.FB) {
        if (this.props.onFailure) {
          this.props.onFailure({ status: "facebookNotLoaded" })
        }

        return
      }

      window.FB.getLoginStatus(response => {
        if (response.status === "connected") {
          this.checkLoginState(response)
        } else {
          window.FB.login(this.checkLoginState, { scope, return_scopes: returnScopes, auth_type: params.auth_type })
        }
      })
    }
  }

  render() {
    const { render } = this.props

    if (!render) {
      throw new Error("ReactFacebookLogin requires a render prop to render")
    }

    const propsForRender = {
      onClick: this.click,
      isDisabled: !!this.props.isDisabled,
      isProcessing: this.state.isProcessing,
      isSdkLoaded: this.state.isSdkLoaded
    }
    return this.props.render?.(propsForRender)
  }
}

export const initFacebookSDK = (props: Partial<Props>) => {
  if (document.getElementById("facebook-jssdk")) {
    return
  }
  const { appId, xfbml = false, cookie = false, version = "3.1", language = "en_US" } = props
  window.fbAsyncInit =
    window.fbAsyncInit ||
    (() => {
      window.FB.init({
        version: `v${version}`,
        appId,
        xfbml,
        cookie
      })
    })
  const element = document.getElementsByTagName("script")[0]
  const fjs = element
  let js = element
  js = document.createElement("script")
  js.id = "facebook-jssdk"
  js.src = `https://connect.facebook.net/${language}/sdk.js`
  fjs.parentNode?.insertBefore(js, fjs)
}
