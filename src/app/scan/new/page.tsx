'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { NICHES } from '@/lib/niches'

export default function NewScanPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [domains, setDomains] = useState('')
  const [selectedNiches, setSelectedNiches] = useState<string[]>([])
  const [maxResults, setMaxResults] = useState(10)
  const [yearFilter, setYearFilter] = useState(['2026', '2025'])
  const [languageCode, setLanguageCode] = useState('en')
  const [locationCode, setLocationCode] = useState(2840)

  const handleNicheToggle = (nicheId: string) => {
    setSelectedNiches((prev) =>
      prev.includes(nicheId) ? prev.filter((id) => id !== nicheId) : [...prev, nicheId]
    )
  }

  const handleYearToggle = (year: string) => {
    setYearFilter((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const domainList = domains
      .split('\n')
      .map((d) => d.trim())
      .filter((d) => d.length > 0)

    if (domainList.length === 0) {
      setError('Please enter at least one domain')
      return
    }

    if (selectedNiches.length === 0) {
      setError('Please select at least one niche')
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domains: domainList,
          niches: selectedNiches,
          options: {
            maxResultsPerDomain: maxResults,
            yearFilter,
            languageCode,
            locationCode,
          },
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to create scan')
      }

      const data = await response.json()
      router.push(`/scan/${data.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const selectAllNiches = () => setSelectedNiches(NICHES.map((n) => n.id))
  const clearAllNiches = () => setSelectedNiches([])

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-4">
          <Link href="/" className="text-gray-600 hover:text-gray-900">
            &larr; Back
          </Link>
          <h1 className="text-xl font-semibold text-gray-900">New Scan</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Domains</CardTitle>
                <CardDescription>Enter the domains you want to scan (one per line)</CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="example.com&#10;another-site.com&#10;competitor.io"
                  rows={6}
                  value={domains}
                  onChange={(e) => setDomains(e.target.value)}
                  disabled={isLoading}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>Niches</CardTitle>
                    <CardDescription>Select the niches to search for</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="ghost" size="sm" onClick={selectAllNiches}>
                      Select All
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={clearAllNiches}>
                      Clear
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {NICHES.map((niche) => (
                    <div key={niche.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={niche.id}
                        checked={selectedNiches.includes(niche.id)}
                        onCheckedChange={() => handleNicheToggle(niche.id)}
                        disabled={isLoading}
                      />
                      <Label htmlFor={niche.id} className="text-sm cursor-pointer">
                        {niche.name}
                      </Label>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Options</CardTitle>
                <CardDescription>Configure scan parameters</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="maxResults">Max Results Per Domain</Label>
                    <Input
                      id="maxResults"
                      type="number"
                      min={1}
                      max={100}
                      value={maxResults}
                      onChange={(e) => setMaxResults(parseInt(e.target.value) || 10)}
                      disabled={isLoading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="languageCode">Language Code</Label>
                    <Input
                      id="languageCode"
                      value={languageCode}
                      onChange={(e) => setLanguageCode(e.target.value)}
                      disabled={isLoading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="locationCode">Location Code (US = 2840)</Label>
                    <Input
                      id="locationCode"
                      type="number"
                      value={locationCode}
                      onChange={(e) => setLocationCode(parseInt(e.target.value) || 2840)}
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Year Filter</Label>
                  <div className="flex gap-4">
                    {['2026', '2025', '2024', '2023'].map((year) => (
                      <div key={year} className="flex items-center space-x-2">
                        <Checkbox
                          id={`year-${year}`}
                          checked={yearFilter.includes(year)}
                          onCheckedChange={() => handleYearToggle(year)}
                          disabled={isLoading}
                        />
                        <Label htmlFor={`year-${year}`} className="text-sm cursor-pointer">
                          {year}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-4">
              <Link href="/">
                <Button type="button" variant="outline" disabled={isLoading}>
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Creating...' : 'Start Scan'}
              </Button>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}
