/**
 * Web stand-in for `react-native-maps`, aliased in metro.config.js when the
 * platform is `web` (iOS/Android keep resolving the real package).
 *
 * On web the map screen never reaches `<MapView>` — `getMapsAvailability()`
 * reports `nativeTiles: false` — but the module is imported at the top of
 * `map.tsx`, so the specifier must resolve, the class type must satisfy
 * `useRef<MapView>`, and any accidental mount must degrade to an honest
 * placeholder instead of a white screen.
 */
import React from 'react'
import { Text, View } from 'react-native'

export type Region = {
  latitude: number
  longitude: number
  latitudeDelta: number
  longitudeDelta: number
}

export const PROVIDER_DEFAULT = 'default'
export const PROVIDER_GOOGLE = 'google'

type MapViewProps = {
  children?: React.ReactNode
  style?: Record<string, unknown> | Array<Record<string, unknown>>
  region?: Region
  initialRegion?: Region
  onRegionChangeComplete?: (region: Region) => void
  showsUserLocation?: boolean
  provider?: string
}

class MapView extends React.Component<MapViewProps> {
  /** Accepted so `mapRef.current?.animateToRegion(...)` is a no-op, not a crash. */
  animateToRegion(_region: Region, _duration?: number): void {}

  render() {
    return (
      <View
        style={[
          { alignItems: 'center', justifyContent: 'center', backgroundColor: '#E6D2C2', padding: 24 },
          this.props.style,
        ]}
      >
        <Text style={{ color: '#49352D', textAlign: 'center', lineHeight: 22 }}>
          The live map is part of the mobile app. Open Pillow Thief in Expo Go or a development build for
          interactive tiles — the provider list below has everything on this screen.
        </Text>
        {this.props.children}
      </View>
    )
  }
}

type MarkerProps = {
  children?: React.ReactNode
  coordinate?: { latitude: number; longitude: number }
  title?: string
  onPress?: () => void
}

class Marker extends React.Component<MarkerProps> {
  render() {
    // Markers only make sense on a real map canvas; keep the tree valid.
    return this.props.children ?? null
  }
}

export default MapView
export { Marker }
