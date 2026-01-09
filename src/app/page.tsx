import { redirect } from 'next/navigation'
import Link from 'next/link'
import { auth, signOut } from '@/lib/auth'
import { db } from '@/lib/db'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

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

export default async function DashboardPage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect('/login')
  }

  const scanJobs = await db.scanJob.findMany({
    where: { createdById: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      _count: {
        select: { candidateUrls: true, domainInputs: true },
      },
    },
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-xl font-semibold text-gray-900">Listicle Finder</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">{session.user.email}</span>
            <form
              action={async () => {
                'use server'
                await signOut({ redirectTo: '/login' })
              }}
            >
              <Button variant="ghost" size="sm" type="submit">
                Sign Out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Scan Jobs</h2>
          <Link href="/scan/new">
            <Button>New Scan</Button>
          </Link>
        </div>

        {scanJobs.length === 0 ? (
          <Card>
            <CardHeader className="text-center">
              <CardTitle>No scan jobs yet</CardTitle>
              <CardDescription>
                Create your first scan to discover listicle articles on competitor domains.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Link href="/scan/new">
                <Button>Create First Scan</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Created</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Domains</TableHead>
                    <TableHead>Results</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Errors</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scanJobs.map((job) => {
                    const options = job.options as { niches?: string[] }
                    return (
                      <TableRow key={job.id}>
                        <TableCell className="whitespace-nowrap">
                          {new Date(job.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusVariant(job.status)}>{job.status}</Badge>
                        </TableCell>
                        <TableCell>{job._count.domainInputs}</TableCell>
                        <TableCell>{job._count.candidateUrls}</TableCell>
                        <TableCell>
                          {job.totalCandidates > 0
                            ? `${job.processedCandidates}/${job.totalCandidates}`
                            : '-'}
                        </TableCell>
                        <TableCell>
                          {job.errorsCount > 0 ? (
                            <span className="text-red-600">{job.errorsCount}</span>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell>
                          <Link href={`/scan/${job.id}`}>
                            <Button variant="ghost" size="sm">
                              View
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
