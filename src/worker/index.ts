import { Worker, Job } from 'bullmq'
import { getRedisConnectionOptions } from '../lib/redis'
import { db } from '../lib/db'
import { serpSearch, buildSearchQuery } from '../lib/dataforseo'
import { fetchAndScore } from '../lib/scoring'
import { getNicheKeywords } from '../lib/niches'
import { ScanJobData } from '../lib/queue'

const CONCURRENT_JOBS = 5
const CONCURRENT_FETCHES = 3

async function processJob(job: Job<ScanJobData>) {
  const { scanJobId, domain, niches, options } = job.data

  console.log(`[Worker] Processing job ${job.id} for domain: ${domain}`)

  try {
    await db.scanJob.update({
      where: { id: scanJobId },
      data: { status: 'RUNNING' },
    })

    for (const nicheId of niches) {
      const nicheKeywords = getNicheKeywords(nicheId)
      const query = buildSearchQuery(domain, nicheKeywords, options.yearFilter)

      console.log(`[Worker] Searching: ${query}`)

      let results
      try {
        results = await serpSearch(query, {
          locationCode: options.locationCode,
          languageCode: options.languageCode,
          depth: options.maxResultsPerDomain,
        })
      } catch (error) {
        console.error(`[Worker] SERP search failed for ${domain}/${nicheId}:`, error)
        await db.scanJob.update({
          where: { id: scanJobId },
          data: { errorsCount: { increment: 1 } },
        })
        continue
      }

      console.log(`[Worker] Found ${results.length} results for ${domain}/${nicheId}`)

      await db.scanJob.update({
        where: { id: scanJobId },
        data: { totalCandidates: { increment: results.length } },
      })

      const chunks: typeof results[] = []
      for (let i = 0; i < results.length; i += CONCURRENT_FETCHES) {
        chunks.push(results.slice(i, i + CONCURRENT_FETCHES))
      }

      for (const chunk of chunks) {
        await Promise.all(
          chunk.map(async (result) => {
            const candidate = await db.candidateUrl.create({
              data: {
                scanJobId,
                domain,
                niche: nicheId,
                url: result.url,
                title: result.title,
              },
            })

            try {
              const scoringResult = await fetchAndScore(result.url, nicheKeywords)

              await db.candidateUrl.update({
                where: { id: candidate.id },
                data: {
                  title: scoringResult.extracted.title || result.title,
                  h1: scoringResult.extracted.h1,
                  metaDescription: scoringResult.extracted.metaDescription,
                  year: scoringResult.year,
                  score: scoringResult.score,
                  flags: scoringResult.flags,
                  hostingerMention: scoringResult.hostingerMention,
                  fetchedAt: new Date(),
                },
              })
            } catch (error) {
              const errorMessage = error instanceof Error ? error.message : 'Unknown error'
              console.error(`[Worker] Failed to fetch/score ${result.url}:`, errorMessage)

              await db.candidateUrl.update({
                where: { id: candidate.id },
                data: {
                  error: errorMessage,
                  fetchedAt: new Date(),
                },
              })

              await db.scanJob.update({
                where: { id: scanJobId },
                data: { errorsCount: { increment: 1 } },
              })
            }

            await db.scanJob.update({
              where: { id: scanJobId },
              data: { processedCandidates: { increment: 1 } },
            })
          })
        )
      }
    }

    const scanJob = await db.scanJob.findUnique({
      where: { id: scanJobId },
      include: { domainInputs: true },
    })

    if (scanJob) {
      const allDomainsForJob = scanJob.domainInputs.map((d) => d.domain)
      const currentDomainIndex = allDomainsForJob.indexOf(domain)
      const isLastDomain = currentDomainIndex === allDomainsForJob.length - 1

      if (isLastDomain) {
        await db.scanJob.update({
          where: { id: scanJobId },
          data: { status: 'DONE' },
        })
        console.log(`[Worker] Scan job ${scanJobId} completed`)
      }
    }
  } catch (error) {
    console.error(`[Worker] Job ${job.id} failed:`, error)

    await db.scanJob.update({
      where: { id: scanJobId },
      data: {
        status: 'FAILED',
        errorsCount: { increment: 1 },
      },
    })

    throw error
  }
}

const worker = new Worker<ScanJobData>('scan-jobs', processJob, {
  connection: getRedisConnectionOptions(),
  concurrency: CONCURRENT_JOBS,
  limiter: {
    max: 10,
    duration: 1000,
  },
})

worker.on('completed', (job) => {
  console.log(`[Worker] Job ${job.id} completed successfully`)
})

worker.on('failed', (job, error) => {
  console.error(`[Worker] Job ${job?.id} failed:`, error.message)
})

worker.on('error', (error) => {
  console.error('[Worker] Worker error:', error)
})

console.log('[Worker] Scan worker started and listening for jobs...')

process.on('SIGTERM', async () => {
  console.log('[Worker] SIGTERM received, closing worker...')
  await worker.close()
  process.exit(0)
})

process.on('SIGINT', async () => {
  console.log('[Worker] SIGINT received, closing worker...')
  await worker.close()
  process.exit(0)
})
