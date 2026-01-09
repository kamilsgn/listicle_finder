const getRedisUrl = () => {
  const url = process.env.REDIS_URL
  if (!url) {
    throw new Error('REDIS_URL environment variable is not set')
  }
  return url
}

export function getRedisConnectionOptions() {
  return {
    url: getRedisUrl(),
    maxRetriesPerRequest: null,
  }
}
