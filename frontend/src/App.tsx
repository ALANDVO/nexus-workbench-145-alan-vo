import { useState, useEffect } from 'react'
import { PluginCatalog } from './PluginCatalog'
import { SkillBrowser } from './SkillBrowser'
import { IssueBrowser } from './IssueBrowser'

function App() {
  const [health, setHealth] = useState<{ status: string; service: string; version: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'plugins' | 'skills' | 'issues'>('plugins')

  useEffect(() => {
    fetch('/api/v1/health')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then(data => setHealth(data))
      .catch(err => setError(err.message))
  }, [])

  return (
    <div style={styles.container}>
      <header>
        <h1>Alan Vo Nexus Workbench</h1>
        <p>{activeTab === 'issues' ? 'GitHub Issues' : activeTab === 'skills' ? 'Skill Browser' : 'Plugin Catalog'}</p>
      </header>

      <nav style={styles.tabs}>
        <div className={styles.tab} onClick={() => setActiveTab('plugins')}>Plugins</div>
        <div className={styles.tab} onClick={() => setActiveTab('skills')}>Skills</div>
        <div className={styles.tab} onClick={() => setActiveTab('issues')}>Issues</div>
      </nav>

      {activeTab === 'plugins' && <PluginCatalog />}
      {activeTab === 'skills' && <SkillBrowser />}
      {activeTab === 'issues' && <IssueBrowser />}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: { minHeight: '100vh', padding: '1rem' },
  header: { marginBottom: '1rem' },
  title: { margin: '0', fontSize: '1.5rem' },
  subtitle: { color: '#6c757d', marginBottom: '1.5rem' },
  main: { },
  card: { },
  error: {
    color: '#c62828',
  },
  badgeOk: { },
  tabs: {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '1rem',
    background: '#f8f9fa',
    borderRadius: '4px',
    padding: '0.25rem',
  },
  tab: {
    padding: '0.5rem 0.75rem',
    cursor: 'pointer',
    borderRadius: '3px',
    fontSize: '0.875rem',
    color: '#6c757d',
  },
  tabActive: {
    color: '#0062cc',
    background: '#e9ecef',
    borderRadius: '3px',
  },
}

export default App
