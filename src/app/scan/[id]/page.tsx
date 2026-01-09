'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { NICHES } from '@/lib/niches'

interface CandidateUrl {
  id: string
  domain: string
  niche: string
  url: string
  title: string | null
  h1: string | null
  year: number | null
  score: number
  flags: string[]
  hostingerMention: boolean
  fetchedAt: string | null
  error: string | null
}

interface ScanJob {
  id: string
  createdAt: string
  status: string
  options: {
    niches: string[]
    maxResultsPerDomain: number
    yearFilter: string[]
  }
  totalDomains: number
  totalCandidates: number
  processedCandidates: number
  errorsCount: number
  domainInputs: { domain: string }[]
}

interface ScanData {
  job: ScanJob
  results: CandidateUrl[]
  total: number
  page: number
  pageSize: number
}

function getStatusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'success' | 'warning' {
  switch (status) {
    case 'DONE':
      return 'success'
    case 'RUNNING':
      return 'warning'
    case 'FAILED':
      return 'destructive'
    default:
      return 'secondary'
  }
}

export default function ScanResultsPage() {
  const params = useParams()
  const scanId = params.id as string

  const [data, setData] = useState<ScanData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [page, setPage] = useState(1)
  const [nicheFilter, setNicheFilter] = useState<string>('all')
  const [minScore, setMinScore] = useState<string>('')
  const [yearFilter, setYearFilter] = useState<string>('all')
  const [hostingerFilter, setHostingerFilter] = useState<string>('all')

  const fetchData = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: '50',
      })
      if (nicheFilter !== 'all') params.set('niche', nicheFilter)
      if (minScore) params.set('minScore', minScore)
      if (yearFilter !== 'all') params.set('year', yearFilter)
      if (hostingerFilter !== 'all') params.set('hostingerMention', hostingerFilter)

      const response = await fetch(`/api/scan/${scanId}?${params}`)
      if (!response.ok) {
        throw new Error('Failed to fetch scan data')
      }
      const result = await response.json()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [scanId, page, nicheFilter, minScore, yearFilter, hostingerFilter])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    if (data?.job.status === 'RUNNING' || data?.job.status === 'QUEUED') {
      const interval = setInterval(fetchData, 5000)
      return () => clearInterval(interval)
    }
  }, [data?.job.status, fetchData])

  const handleExportCSV = () => {
    if (!data) return

    const headers = ['Domain', 'URL', 'Title', 'Niche', 'Year', 'Score', 'Hostinger Mention', 'Flags', 'Fetched At']
    const rows = data.results.map((r) => [
      r.domain,
      r.url,
      r.title || '',
      NICHES.find((n) => n.id === r.niche)?.name || r.niche,
      r.year?.toString() || '',
      r.score.toString(),
      r.hostingerMention ? 'Yes' : 'No',
      r.flags.join('; '),
      r.fetchedAt || '',
    ])

    const csvContent = [headers, ...rows].map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `scan-${scanId}-results.csv`
    link.click()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>{error || 'Failed to load scan data'}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/">
              <Button>Back to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const { job, results, total } = data
  const totalPages = Math.ceil(total / 50)
  const progress = job.totalCandidates > 0 ? Math.round((job.processedCandidates / job.totalCandidates) * 100) : 0

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-4">
          <Link href="/" className="text-gray-600 hover:text-gray-900">
            &larr; Back
          </Link>
          <h1 className="text-xl font-semibold text-gray-900">Scan Results</h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Status</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant={getStatusVariant(job.status)} className="text-lg px-3 py-1">
                {job.status}
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Progress</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{progress}%</div>
              <div className="text-sm text-gray-500">
                {job.processedCandidates} / {job.totalCandidates} processed
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Domains</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{job.totalDomains}</div>
              <div className="text-sm text-gray-500 truncate">
                {job.domainInputs.slice(0, 3).map((d) => d.domain).join(', ')}
                {job.domainInputs.length > 3 && '...'}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Errors</CardDescription>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${job.errorsCount > 0 ? 'text-red-600' : ''}`}>
                {job.errorsCount}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Filters</CardTitle>
              </div>
              <Button variant="outline" onClick={handleExportCSV}>
                Export CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>Niche</Label>
                <Select value={nicheFilter} onValueChange={setNicheFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All niches" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All niches</SelectItem>
                    {NICHES.map((niche) => (
                      <SelectItem key={niche.id} value={niche.id}>
                        {niche.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Min Score</Label>
                <Input
                  type="number"
                  placeholder="0"
                  min={0}
                  max={100}
                  value={minScore}
                  onChange={(e) => setMinScore(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Year</Label>
                <Select value={yearFilter} onValueChange={setYearFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All years" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All years</SelectItem>
                    <SelectItem value="2026">2026</SelectItem>
                    <SelectItem value="2025">2025</SelectItem>
                    <SelectItem value="2024">2024</SelectItem>
                    <SelectItem value="2023">2023</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Hostinger Mention</Label>
                <Select value={hostingerFilter} onValueChange={setHostingerFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any</SelectItem>
                    <SelectItem value="true">Yes</SelectItem>
                    <SelectItem value="false">No</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Domain</TableHead>
                  <TableHead>URL</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Niche</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Hostinger</TableHead>
                  <TableHead>Flags</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                      No results found
                    </TableCell>
                  </TableRow>
                ) : (
                  results.map((result) => (
                    <TableRow key={result.id}>
                      <TableCell className="font-medium">{result.domain}</TableCell>
                      <TableCell className="max-w-[200px]">
                        <a
                          href={result.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline truncate block"
                          title={result.url}
                        >
                          {new URL(result.url).pathname.substring(0, 40)}...
                        </a>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate" title={result.title || ''}>
                        {result.title || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {NICHES.find((n) => n.id === result.niche)?.name || result.niche}
                        </Badge>
                      </TableCell>
                      <TableCell>{result.year || '-'}</TableCell>
                      <TableCell>
                        <Badge
                          variant={result.score >= 50 ? 'success' : result.score >= 30 ? 'warning' : 'secondary'}
                        >
                          {result.score}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {result.hostingerMention ? (
                          <Badge variant="success">Yes</Badge>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {result.flags.slice(0, 3).map((flag) => (
                            <Badge key={flag} variant="outline" className="text-xs">
                              {flag.replace(/_/g, ' ')}
                            </Badge>
                          ))}
                          {result.flags.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{result.flags.length - 3}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {totalPages > 1 && (
          <div className="flex justify-center gap-2">
            <Button variant="outline" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="flex items-center px-4 text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>
            <Button variant="outline" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}
