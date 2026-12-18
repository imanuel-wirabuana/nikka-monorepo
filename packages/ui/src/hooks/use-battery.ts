import { useEffect, useState } from "react"

export interface BatteryState {
  charging: boolean
  chargingTime: number
  dischargingTime: number
  level: number
}

interface BatteryManager extends Readonly<BatteryState>, EventTarget {
  onchargingchange: (() => void) | null
  onchargingtimechange: (() => void) | null
  ondischargingtimechange: (() => void) | null
  onlevelchange: (() => void) | null
}

interface NavigatorWithPossibleBattery extends Navigator {
  getBattery?: () => Promise<BatteryManager>
}

export type UseBatteryState =
  | { isSupported: false }
  | { isSupported: true; fetched: false }
  | (BatteryState & { isSupported: true; fetched: true })

const nav: NavigatorWithPossibleBattery | undefined =
  typeof navigator !== "undefined" ? navigator : undefined
const isBatteryApiSupported = Boolean(nav && typeof nav.getBattery === "function")

function useBatteryMock(): UseBatteryState {
  return { isSupported: false }
}

/**
 * React hook that tracks browser Battery Status API state.
 */
function useBatteryImpl(): UseBatteryState {
  const [state, setState] = useState<UseBatteryState>({
    isSupported: true,
    fetched: false,
  })

  useEffect(() => {
    let isMounted = true
    let battery: BatteryManager | null = null

    const handleChange = () => {
      if (!isMounted || !battery) {
        return
      }
      setState({
        isSupported: true,
        fetched: true,
        level: battery.level,
        charging: battery.charging,
        dischargingTime: battery.dischargingTime,
        chargingTime: battery.chargingTime,
      })
    }

    nav?.getBattery?.()
      .then((bat: BatteryManager) => {
        if (!isMounted) {
          return
        }
        battery = bat
        bat.addEventListener("chargingchange", handleChange)
        bat.addEventListener("chargingtimechange", handleChange)
        bat.addEventListener("dischargingtimechange", handleChange)
        bat.addEventListener("levelchange", handleChange)
        handleChange()
      })
      .catch(() => {
        if (isMounted) {
          setState({ isSupported: false })
        }
      })

    return () => {
      isMounted = false
      if (battery) {
        battery.removeEventListener("chargingchange", handleChange)
        battery.removeEventListener("chargingtimechange", handleChange)
        battery.removeEventListener("dischargingtimechange", handleChange)
        battery.removeEventListener("levelchange", handleChange)
      }
    }
  }, [])

  return state
}

export const useBattery = isBatteryApiSupported ? useBatteryImpl : useBatteryMock

export default useBattery
