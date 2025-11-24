'use client'

import { useState } from 'react'

interface ScrapeResult {
  url: string
  title?: string
  description?: string
  data: any
  links?: string[]
  images?: string[]
  metadata?: {
    scrapedAt: string
    elementsFound: number
    loadTime: number
  }
}

export default function Home() {
  const [url, setUrl] = useState('')
  const [scrapeType, setScrapeType] = useState('text')
  const [customSelector, setCustomSelector] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ScrapeResult | null>(null)
  const [error, setError] = useState('')

  const handleScrape = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await fetch('/api/scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url,
          scrapeType,
          customSelector,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to scrape')
      }

      setResult(data)
    } catch (err: any) {
      setError(err.message || 'An error occurred while scraping')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <div className="header">
        <h1>🕷️ Web Scraping Agent</h1>
        <p>Extract data from any website with intelligent parsing</p>
      </div>

      <div className="card">
        <form onSubmit={handleScrape}>
          <div className="form-group">
            <label htmlFor="url">Website URL</label>
            <input
              id="url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="scrapeType">Scrape Type</label>
            <select
              id="scrapeType"
              value={scrapeType}
              onChange={(e) => setScrapeType(e.target.value)}
            >
              <option value="text">Text Content</option>
              <option value="links">All Links</option>
              <option value="images">All Images</option>
              <option value="metadata">Page Metadata</option>
              <option value="custom">Custom Selector</option>
              <option value="full">Full Page Analysis</option>
            </select>
          </div>

          {scrapeType === 'custom' && (
            <div className="form-group">
              <label htmlFor="selector">CSS Selector</label>
              <textarea
                id="selector"
                value={customSelector}
                onChange={(e) => setCustomSelector(e.target.value)}
                placeholder="e.g., .article-title, #content, h1, p"
              />
            </div>
          )}

          <button type="submit" className="button" disabled={loading}>
            {loading ? 'Scraping...' : 'Start Scraping'}
          </button>
        </form>
      </div>

      {loading && (
        <div className="card">
          <div className="loading">Analyzing website</div>
        </div>
      )}

      {error && (
        <div className="card">
          <div className="error">{error}</div>
        </div>
      )}

      {result && (
        <div className="card">
          <h3>Scraping Results</h3>

          {result.metadata && (
            <div className="stats">
              <div className="stat-card">
                <div className="number">{result.metadata.elementsFound}</div>
                <div className="label">Elements Found</div>
              </div>
              <div className="stat-card">
                <div className="number">{result.metadata.loadTime}ms</div>
                <div className="label">Load Time</div>
              </div>
            </div>
          )}

          <div className="results">
            {result.title && (
              <div className="result-item">
                <strong>Title:</strong>
                <p>{result.title}</p>
              </div>
            )}

            {result.description && (
              <div className="result-item">
                <strong>Description:</strong>
                <p>{result.description}</p>
              </div>
            )}

            {result.links && result.links.length > 0 && (
              <div className="result-item">
                <strong>Links Found ({result.links.length}):</strong>
                {result.links.slice(0, 10).map((link, idx) => (
                  <p key={idx}>{link}</p>
                ))}
                {result.links.length > 10 && <p>... and {result.links.length - 10} more</p>}
              </div>
            )}

            {result.images && result.images.length > 0 && (
              <div className="result-item">
                <strong>Images Found ({result.images.length}):</strong>
                {result.images.slice(0, 10).map((img, idx) => (
                  <p key={idx}>{img}</p>
                ))}
                {result.images.length > 10 && <p>... and {result.images.length - 10} more</p>}
              </div>
            )}

            <div className="result-item">
              <strong>Complete Data (JSON):</strong>
              <div className="json-output">
                <pre>{JSON.stringify(result.data, null, 2)}</pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
