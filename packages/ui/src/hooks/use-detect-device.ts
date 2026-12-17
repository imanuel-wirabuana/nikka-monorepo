import { useEffect, useState } from "react"

export type deviceType = "Mobile" | "Tablet" | "Desktop"

export type DeviceState = {
  isSupported: boolean
  deviceType: deviceType
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
}

function getDeviceState(): DeviceState {
  if (typeof navigator === "undefined") {
    return {
      isSupported: false,
      deviceType: "Desktop",
      isMobile: false,
      isTablet: false,
      isDesktop: true,
    }
  }

  const userAgent = navigator.userAgent.toLowerCase()
  const isMobile =
    /iphone|ipad|ipod|android|blackberry|windows phone/g.test(userAgent)
  const isTablet =
    /(ipad|tablet|playbook|silk)|(android(?!.*mobile))/g.test(userAgent)

  if (isMobile) {
    return {
      isSupported: true,
      deviceType: "Mobile",
      isMobile: true,
      isTablet: false,
      isDesktop: false,
    }
  }

  if (isTablet) {
    return {
      isSupported: true,
      deviceType: "Tablet",
      isMobile: false,
      isTablet: true,
      isDesktop: false,
    }
  }

  return {
    isSupported: true,
    deviceType: "Desktop",
    isMobile: false,
    isTablet: false,
    isDesktop: true,
  }
}

/**
 * React hook that returns the type of device the code is running on.
 * @returns {DeviceState} The type of device the code is running on.
 */
export const useDetectDevice = (): DeviceState => {
  const [deviceState, setDeviceState] = useState<DeviceState>(getDeviceState)

  useEffect(() => {
    const handleDeviceDetection = () => {
      setDeviceState(getDeviceState())
    }

    window.addEventListener("resize", handleDeviceDetection)
    return () => {
      window.removeEventListener("resize", handleDeviceDetection)
    }
  }, [])

  return deviceState
}
