import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { Prisma } from '@prisma/client'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const { searchParams } = new URL(request.url)

    const page = parseInt(searchParams.get('page') || '1', 10)
    const pageSize = parseInt(searchParams.get('pageSize') || '50', 10)
    const niche = searchParams.get('niche')
    const minScore = searchParams.get('minScore')
    const year = searchParams.get('year')
    const hostingerMention = searchParams.get('hostingerMention')

    const scanJob = await db.scanJob.findFirst({
      where: {
        id,
        createdById: session.user.id,
      },
      include: {
        domainInputs: {
          select: { domain: true },
        },
      },
    })

    if (!scanJob) {
      return NextResponse.json({ error: 'Scan job not found' }, { status: 404 })
    }

    const whereClause: Prisma.CandidateUrlWhereInput = {
      scanJobId: id,
    }

    if (niche && niche !== 'all') {
      whereClause.niche = niche
    }

    if (minScore) {
      const minScoreNum = parseInt(minScore, 10)
      if (!isNaN(minScoreNum)) {
        whereClause.score = { gte: minScoreNum }
      }
    }

    if (year && year !== 'all') {
      const yearNum = parseInt(year, 10)
      if (!isNaN(yearNum)) {
        whereClause.year = yearNum
      }
    }

    if (hostingerMention && hostingerMention !== 'all') {
      whereClause.hostingerMention = hostingerMention === 'true'
    }

    const [results, total] = await Promise.all([
      db.candidateUrl.findMany({
        where: whereClause,
        orderBy: [{ score: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.candidateUrl.count({ where: whereClause }),
    ])

    return NextResponse.json({
      job: {
        id: scanJob.id,
        createdAt: scanJob.createdAt,
        status: scanJob.status,
        options: scanJob.options,
        totalDomains: scanJob.totalDomains,
        totalCandidates: scanJob.totalCandidates,
        processedCandidates: scanJob.processedCandidates,
        errorsCount: scanJob.errorsCount,
        domainInputs: scanJob.domainInputs,
      },
      results,
      total,
      page,
      pageSize,
    })
  } catch (error) {
    console.error('Error fetching scan:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
