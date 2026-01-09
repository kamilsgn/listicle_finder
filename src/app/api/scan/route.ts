import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { getScanQueue, ScanJobData } from '@/lib/queue'
import { normalizeDomain } from '@/lib/utils'
import { NICHES } from '@/lib/niches'

const createScanSchema = z.object({
  domains: z.array(z.string().min(1)).min(1).max(100),
  niches: z.array(z.string()).min(1),
  options: z.object({
    maxResultsPerDomain: z.number().min(1).max(100).default(10),
    yearFilter: z.array(z.string()).default(['2026', '2025']),
    languageCode: z.string().default('en'),
    locationCode: z.number().default(2840),
  }),
})

export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const parsed = createScanSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { domains, niches, options } = parsed.data

    const validNiches = niches.filter((n) => NICHES.some((niche) => niche.id === n))
    if (validNiches.length === 0) {
      return NextResponse.json({ error: 'No valid niches selected' }, { status: 400 })
    }

    const normalizedDomains = Array.from(new Set(domains.map(normalizeDomain).filter((d) => d.length > 0)))

    if (normalizedDomains.length === 0) {
      return NextResponse.json({ error: 'No valid domains provided' }, { status: 400 })
    }

    const scanJob = await db.scanJob.create({
      data: {
        createdById: session.user.id,
        status: 'QUEUED',
        options: {
          niches: validNiches,
          maxResultsPerDomain: options.maxResultsPerDomain,
          yearFilter: options.yearFilter,
          languageCode: options.languageCode,
          locationCode: options.locationCode,
        },
        totalDomains: normalizedDomains.length,
        domainInputs: {
          create: normalizedDomains.map((domain) => ({ domain })),
        },
      },
    })

    const queue = getScanQueue()

    for (const domain of normalizedDomains) {
      const jobData: ScanJobData = {
        scanJobId: scanJob.id,
        domain,
        niches: validNiches,
        options: {
          maxResultsPerDomain: options.maxResultsPerDomain,
          yearFilter: options.yearFilter,
          languageCode: options.languageCode,
          locationCode: options.locationCode,
        },
      }

      await queue.add(`scan-${scanJob.id}-${domain}`, jobData, {
        jobId: `${scanJob.id}-${domain}`,
      })
    }

    return NextResponse.json({ id: scanJob.id })
  } catch (error) {
    console.error('Error creating scan:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
