import { NextRequest, NextResponse } from 'next/server'
import * as cheerio from 'cheerio'

export async function POST(request: NextRequest) {
  const startTime = Date.now()

  try {
    const { url, scrapeType, customSelector } = await request.json()

    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      )
    }

    // Validate URL
    let parsedUrl: URL
    try {
      parsedUrl = new URL(url)
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      )
    }

    // Fetch the webpage
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      },
    })

    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to fetch: ${response.status} ${response.statusText}` },
        { status: response.status }
      )
    }

    const html = await response.text()
    const $ = cheerio.load(html)

    let data: any = {}
    let title = $('title').text().trim()
    let description = $('meta[name="description"]').attr('content') || ''
    let links: string[] = []
    let images: string[] = []

    switch (scrapeType) {
      case 'text':
        // Extract main text content
        $('script, style, nav, header, footer').remove()
        const textContent = $('body').text().replace(/\s+/g, ' ').trim()
        data = {
          title,
          textContent: textContent.substring(0, 5000), // Limit to 5000 chars
          paragraphs: $('p').map((_, el) => $(el).text().trim()).get().filter(p => p.length > 20),
          headings: $('h1, h2, h3').map((_, el) => ({
            tag: el.name,
            text: $(el).text().trim()
          })).get()
        }
        break

      case 'links':
        // Extract all links
        links = $('a[href]')
          .map((_, el) => {
            const href = $(el).attr('href')
            if (!href) return null
            try {
              return new URL(href, url).href
            } catch {
              return null
            }
          })
          .get()
          .filter((link): link is string => link !== null && link !== '')

        data = {
          links,
          linkCount: links.length,
          internalLinks: links.filter(link => link.includes(parsedUrl.hostname)),
          externalLinks: links.filter(link => !link.includes(parsedUrl.hostname))
        }
        break

      case 'images':
        // Extract all images
        images = $('img[src]')
          .map((_, el) => {
            const src = $(el).attr('src')
            if (!src) return null
            try {
              return new URL(src, url).href
            } catch {
              return null
            }
          })
          .get()
          .filter((img): img is string => img !== null && img !== '')

        data = {
          images,
          imageCount: images.length,
          imageDetails: $('img').map((_, el) => ({
            src: $(el).attr('src'),
            alt: $(el).attr('alt') || '',
            title: $(el).attr('title') || ''
          })).get().slice(0, 50)
        }
        break

      case 'metadata':
        // Extract metadata
        const metaTags: Record<string, string> = {}
        $('meta').each((_, el) => {
          const name = $(el).attr('name') || $(el).attr('property') || ''
          const content = $(el).attr('content') || ''
          if (name && content) {
            metaTags[name] = content
          }
        })

        data = {
          title,
          description,
          metaTags,
          openGraph: {
            title: $('meta[property="og:title"]').attr('content'),
            description: $('meta[property="og:description"]').attr('content'),
            image: $('meta[property="og:image"]').attr('content'),
            url: $('meta[property="og:url"]').attr('content'),
          },
          twitter: {
            card: $('meta[name="twitter:card"]').attr('content'),
            title: $('meta[name="twitter:title"]').attr('content'),
            description: $('meta[name="twitter:description"]').attr('content'),
            image: $('meta[name="twitter:image"]').attr('content'),
          },
          canonical: $('link[rel="canonical"]').attr('href'),
        }
        break

      case 'custom':
        // Use custom selector
        if (!customSelector) {
          return NextResponse.json(
            { error: 'Custom selector is required' },
            { status: 400 }
          )
        }

        const elements = $(customSelector)
        data = {
          selector: customSelector,
          count: elements.length,
          results: elements.map((_, el) => ({
            tag: el.name,
            text: $(el).text().trim(),
            html: $(el).html(),
            attributes: el.attribs
          })).get().slice(0, 100)
        }
        break

      case 'full':
        // Full page analysis
        $('script, style').remove()

        links = $('a[href]')
          .map((_, el) => {
            const href = $(el).attr('href')
            if (!href) return null
            try {
              return new URL(href, url).href
            } catch {
              return null
            }
          })
          .get()
          .filter((link): link is string => link !== null && link !== '')

        images = $('img[src]')
          .map((_, el) => {
            const src = $(el).attr('src')
            if (!src) return null
            try {
              return new URL(src, url).href
            } catch {
              return null
            }
          })
          .get()
          .filter((img): img is string => img !== null && img !== '')

        data = {
          title,
          description,
          headings: $('h1, h2, h3, h4, h5, h6').map((_, el) => ({
            level: el.name,
            text: $(el).text().trim()
          })).get(),
          paragraphs: $('p').map((_, el) => $(el).text().trim()).get().filter(p => p.length > 20).slice(0, 50),
          linkCount: links.length,
          imageCount: images.length,
          formCount: $('form').length,
          tableCount: $('table').length,
          scriptCount: $('script').length,
          stylesheetCount: $('link[rel="stylesheet"]').length,
        }
        break

      default:
        return NextResponse.json(
          { error: 'Invalid scrape type' },
          { status: 400 }
        )
    }

    const loadTime = Date.now() - startTime

    return NextResponse.json({
      url,
      title,
      description,
      data,
      links: links.length > 0 ? links : undefined,
      images: images.length > 0 ? images : undefined,
      metadata: {
        scrapedAt: new Date().toISOString(),
        elementsFound: Object.keys(data).length,
        loadTime,
      },
    })
  } catch (error: any) {
    console.error('Scraping error:', error)
    return NextResponse.json(
      { error: error.message || 'An error occurred during scraping' },
      { status: 500 }
    )
  }
}
