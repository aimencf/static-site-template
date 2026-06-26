// script.js – complete page renderer for Nabi CMS static site

;(function () {
  'use strict'

  const API_BASE = window.NABI_CMS_API || '/api'
  const TARGET_ID = 'nabi-cms'
  const target = document.getElementById(TARGET_ID)
  if (!target) return

  // Determine page slug from URL path
  const slug = location.pathname === '/' ? 'home' : location.pathname.slice(1)

  // ── DOM helpers ────────────────────────────────────
  function el(tag, attrs = {}, children = []) {
    const e = document.createElement(tag)
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'style' && typeof v === 'object') Object.assign(e.style, v)
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
      else e.setAttribute(k, v)
    })
    children.forEach((c) => e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c))
    return e
  }

  function getText(field) {
    if (!field) return ''
    if (typeof field === 'string') return field
    return field.en || field.ar || field.fr || ''
  }

  // ── Section renderers ──────────────────────────────
  const renderers = {
    HeroSection(section) {
      const c = section.content || {}
      const wrap = el('section', {
        class: 'nabi-hero',
        style: {
          backgroundColor: c.bgColor || '#1a1b1e',
          color: c.textColor || '#fff',
          textAlign: c.align || 'center',
          padding: '60px 20px',
        },
      })
      if (c.headline) wrap.appendChild(el('h1', {}, [getText(c.headline)]))
      if (c.subhead) wrap.appendChild(el('p', {}, [getText(c.subhead)]))
      if (c.ctaLabel && c.ctaLink) {
        wrap.appendChild(
          el(
            'a',
            {
              href: c.ctaLink,
              style: {
                display: 'inline-block',
                marginTop: '16px',
                padding: '10px 24px',
                background: '#6c63ff',
                color: '#fff',
                borderRadius: '4px',
                textDecoration: 'none',
              },
            },
            [getText(c.ctaLabel)],
          ),
        )
      }
      return wrap
    },

    TileLayoutSection(section) {
      const conf = section.content?.confElt
      if (!conf) return el('div')

      const container = el('div', {
        class: 'nabi-tiles',
        style: { maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' },
      })
      const row = el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '16px' } })

      // Left column
      if (conf.left?.box) {
        const box = conf.left.box
        const col = el('div', { style: { flex: `0 0 ${(conf.left.w || 5) * 8.33}%` } })
        if (box.title?.val) col.appendChild(el('h2', {}, [getText(box.title.val)]))
        if (box.msg?.val) col.appendChild(el('p', {}, [getText(box.msg.val)]))
        row.appendChild(col)
      }

      // Right tiles
      const right = conf.right
      if (right?.slides) {
        right.slides.forEach((slide) => {
          const col = el('div', {
            style: {
              flex: `0 0 ${(right.iw || 6) * 8.33}%`,
              backgroundColor: slide.bg || '#2a2d35',
              borderRadius: '8px',
              padding: '16px',
              color: '#f0f1f3',
            },
          })
          if (slide.title?.val) col.appendChild(el('h3', {}, [getText(slide.title.val)]))
          if (slide.msg?.val) col.appendChild(el('p', {}, [getText(slide.msg.val)]))
          if (slide.btn?.show) {
            col.appendChild(
              el(
                'a',
                {
                  href: slide.btn.lk || '#',
                  style: {
                    display: 'inline-block',
                    marginTop: '8px',
                    padding: '8px 16px',
                    background: slide.btn.bg || '#6c63ff',
                    color: '#fff',
                    borderRadius: '4px',
                    textDecoration: 'none',
                  },
                },
                [getText(slide.btn.val)],
              ),
            )
          }
          row.appendChild(col)
        })
      }

      container.appendChild(row)
      return container
    },

    EmbedSection(section) {
      const wrap = el('div', { class: 'nabi-embed' })
      wrap.innerHTML = section.content?.code || ''
      return wrap
    },

    MultiColumnSection(section) {
      const columns = section.content?.columns || []
      const container = el('div', {
        class: 'nabi-multicol',
        style: {
          display: 'flex',
          flexWrap: 'wrap',
          gap: '16px',
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '20px',
        },
      })
      columns.forEach((col) => {
        const colDiv = el('div', { style: { flex: '1 1 250px', minWidth: '250px' } })
        if (col.widget) {
          const renderer = renderers[col.widget.type] || renderers.default
          colDiv.appendChild(renderer({ type: col.widget.type, content: col.widget.props || {} }))
        }
        container.appendChild(colDiv)
      })
      return container
    },

    default(section) {
      return el('div', { class: 'nabi-unknown' }, [`[${section.type || 'unknown'}]`])
    },
  }

  // ── Render ─────────────────────────────────────────
  async function render() {
    try {
      const res = await fetch(`${API_BASE}/pages/${slug}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const page = await res.json()

      target.innerHTML = ''
      document.title = page.title || 'My CMS Site'

      if (page.sections && page.sections.length) {
        page.sections.forEach((section) => {
          const renderer = renderers[section.type] || renderers.default
          target.appendChild(renderer(section))
        })
      } else {
        target.appendChild(el('p', {}, ['This page has no content yet.']))
      }
    } catch (err) {
      target.innerHTML = '<p style="color:red;">Failed to load page content.</p>'
      console.error(err)
    }
  }

  // ── SPA navigation ─────────────────────────────────
  function navigate(path) {
    history.pushState({}, '', path)
    location.reload() // simple reload for full page fetch
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="/"]')
    if (!link || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    navigate(link.getAttribute('href'))
  })

  render()
})()
