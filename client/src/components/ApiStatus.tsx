import { useEffect, useState } from 'react'
import { getHealth } from '../lib/api.ts'

function ApiStatus() {
  const [status, setStatus] = useState('checking...')

  useEffect(() => {
    getHealth()
      .then((health) => setStatus(health.status))
      .catch(() => setStatus('unreachable'))
  }, [])

  return <p className="mt-2 text-gray-600">Server status: {status}</p>
}

export default ApiStatus
