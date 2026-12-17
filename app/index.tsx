import { Platform } from 'react-native'
import { Loader } from '@/components/ui'
import { Landing } from '@/components/auth/landing'
import { useUser } from '@/lib/user-context'

/**
 * Entry. Web, signed out: the public landing page (app download wheel + login button).
 * Otherwise AuthGuard redirects based on session; show a spinner meanwhile.
 */
export default function Index() {
  const { session, ready } = useUser()
  if (Platform.OS === 'web' && ready && !session) return <Landing />
  return <Loader />
}
