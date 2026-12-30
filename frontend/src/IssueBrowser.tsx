import { useEffect, useState } from 'react'

interface GitHubIssue {
  id: number
  title: string
  description: string | null
  status: string
  priority: string
  labels: string[]
  author: string | null
  created_at: string
  updated_at: string | null
  comments: string[]
  assignees: string[]
  url: string
  repository: string
}

interface IssueBrowserProps {
  pluginFilter?: string
  domainFilter?: string
  statusFilter?: string
}

export const IssueBrowser = ({ pluginFilter, domainFilter, statusFilter }: IssueBrowserProps) => {
  const [issues, setIssues] = useState<GitHubIssue[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<{ plugin: string | undefined; domain: string | undefined; status: string | undefined }>({})

  useEffect(() => {
    let mounted = true

    const loadIssues = async () => {
      setLoading(true)
      setError(null)
      try {
        const params = new URLSearchParams()
        if (filters.plugin) params.append('plugin_id', filters.plugin)
        if (filters.domain) params.append('domain', filters.domain)
        if (filters.status) params.append('status', filters.status)

        const resp = await fetch(`/api/v1/issues?${params.toString()}`)
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
        const data = await resp.json()
        setIssues(data.issues)
      } catch (e: any) {
        setError(e.message || 'Failed to load issues')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadIssues()

    return () => { mounted = false }
  }, [filters.plugin, filters.domain, filters.status])

  const applyFilter = (key: 'plugin' | 'domain' | 'status', value: string) => {
    setFilters(prev => {
      const next = { ...prev, [key]: value }
      // Remove if setting same value again (toggle off)
      if (next[key] === prev[key]) return { plugin: undefined, domain: undefined, status: undefined }
      return next
    })
  }

  if (loading) return <p>Loading issues...</p>
  if (error) return <p style={{ color: '#c62828' }}>Error: {error}</p>

  return (
    <div style={{ padding: '1rem' }}>
      <h2>GitHub Issues</h2>
      {issues.length === 0 && <p>No issues found.</p>}
      <IssueFilterBar
        plugin={filters.plugin}
        domain={filters.domain}
        status={filters.status}
        onPluginChange={applyFilter}
        onDomainChange={applyFilter}
        onStatusChange={applyFilter}
      />
      <IssueList issues={issues} />
    </div>
  )
}

const IssueFilterBar = ({
  plugin,
  domain,
  status,
  onPluginChange,
  onDomainChange,
  onStatusChange,
}: {
  plugin: string | undefined
  domain: string | undefined
  status: string | undefined
  onPluginChange: (key: 'plugin' | 'domain' | 'status', value: string) => void
  onDomainChange: (key: 'plugin' | 'domain' | 'status', value: string) => void
  onStatusChange: (key: 'plugin' | 'domain' | 'status', value: string) => void
}) => {
  return (
    <div style={{ marginBottom: '1rem', padding: '0.5rem', background: '#f8f9fa', borderRadius: '4px' }}>
      <strong>Filter:</strong>
      <select
        style={{ marginRight: '0.5rem' }}
        value:selected={plugin !== undefined ? 1 : 0}
        onChange={e => onPluginChange('plugin', e.target.value)}
      >
        <option value="">All plugins</option>
        <option value="bio-research">bio-research</option>
        <option value="marketing">marketing</option>
        <option value="productivity">productivity</option>
      </select>
      <select
        style={{ marginRight: '0.5rem' }}
        value:selected={domain !== undefined ? 1 : 0}
        onChange={e => onDomainChange('domain', e.target.value)}
      >
        <option value="">All domains</option>
        <option value="bio-research">bio-research</option>
        <option value="marketing">marketing</option>
        <option value="productivity">productivity</option>
      </select>
      <select
        style={{ marginRight: '0.5rem' }}
        value:selected={status !== undefined ? 1 : 0}
        onChange={e => onStatusChange('status', e.target.value)}
      >
        <option value="">All statuses</option>
        <option value="open">Open</option>
        <option value="closed">Closed</option>
        <option value="in_progress">In Progress</option>
        <option value="on_hold">On Hold</option>
      </select>
    </div>
  )
}

const IssueList = ({ issues }: { issues: GitHubIssue[] }) => {
  return (
    <div style={{ marginTop: '1rem' }}>
      {issues.map(issue => (
        <IssueCard key={issue.id} issue={issue} />
      ))}
    </div>
  )
}

const IssueCard = ({ issue }: { issue: GitHubIssue }) => {
  const statusColor = issue.status === 'open' ? '#28a745' : issue.status === 'closed' ? '#6c757d' : '#ffc107'
  const priorityColors: Record<string, string> = {
    urgent: '#dc3545',
    high: '#fd7e14',
    medium: '#ffc107',
    low: '#6c757d'
  }
  const priorityColor = priorityColors[issue.priority as keyof typeof priorityColors] || '#6c757d'

  return (
    <div style={{ border: '1px solid #dee2e6', borderRadius: '6px', marginBottom: '1rem', overflow: 'hidden' }}>
      <div style={{ padding: '0.75rem', background: '#e9ecef' }}>
        <a href={issue.url} target="_blank" rel="noopener" style={{ color: '#0062cc', textDecoration: 'none', fontWeight: 'bold' }}>{issue.title}</a>
        <span style={{ float: 'right', color: statusColor, fontSize: '0.75em', marginLeft: '0.5rem' }}>
          {issue.status}
        </span>
      </div>
      <div style={{ padding: '0.5rem' }}>
        <div style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>{issue.description || '(no description)'}</div>
        <div>
          {issue.labels.map((label, idx) => (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                padding: '2px 6px',
                background: '#e2e6ea',
                borderRadius: '3px',
                fontSize: '0.7rem',
                marginRight: '4px',
                marginBottom: '4px',
              }}
            >
              #{label}
            </span>
          ))}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#6c757d', marginTop: '0.25rem' }}>
          Author: {issue.author || 'unknown'} • {issue.repository} • {issue.created_at || 'unknown date'}
        </div>
        {issue.assignees.length > 0 && (
          <div style={{ fontSize: '0.75rem', color: '#6c757d', marginTop: '0.25rem' }}>
            Assignees: {issue.assignees.map((a, i) => (i > 0 ? ', ' : '') + a).trim()}
          </div>
        )}
        <div style={{ fontSize: '0.7rem', color: '#6c757d', marginTop: '0.25rem' }}>
          {issue.comments.length} comment(s)
        </div>
      </div>
    </div>
  )
}
