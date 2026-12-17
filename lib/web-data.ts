import { Platform } from 'react-native'

/**
 * Web only: `data-*` attributes on a React Native view (react-native-web `dataSet`),
 * used by web.css for hover / focus / entrance styles. Native gets nothing.
 *   <View {...webData({ fsEnter: '2' })} />  →  <div data-fs-enter="2">
 */
export function webData(data: Record<string, string>): object {
  return Platform.OS === 'web' ? { dataSet: data } : {}
}
