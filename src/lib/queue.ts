import { Queue } from 'bullmq'
import { getRedisConnectionOptions } from './redis'

let scanQueue: Queue | null = null

export function getScanQueue(): Queue {
  if (!scanQueue) {
    scanQueue = new Queue('scan-jobs', {
      connection: getRedisConnectionOptions(),
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: 100,
        removeOnFail: 100,
      },
    })
  }
  return scanQueue
}

export interface ScanJobData {
  scanJobId: string
  domain: string
  niches: string[]
  options: {
    maxResultsPerDomain: number
    yearFilter: string[]
    languageCode: string
    locationCode: number
  }
}
