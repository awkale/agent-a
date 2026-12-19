import { describe, expect, it } from 'vitest'

import { loadPage, readDistFile } from './dist'

// Netlify Forms detects forms by parsing the deployed HTML, so these attributes
// must be in the static output, not added at runtime.
describe('/contact', () => {
  const page = loadPage('/contact')

  it('promises a reply within two business days', () => {
    expect(page('[data-reply-time]').text().trim()).toBe('We reply within two business days.')
  })
  const form = page('form[name="contact"]')

  it('renders a Netlify form', () => {
    expect(form).toHaveLength(1)
    expect(form.attr('method')?.toUpperCase()).toBe('POST')
    expect(form.is('[data-netlify="true"]')).toBe(true)
    expect(form.find('input[type="hidden"][name="form-name"]').val()).toBe('contact')
  })

  it('has a hidden honeypot field wired to Netlify', () => {
    expect(form.attr('netlify-honeypot')).toBe('bot-field')
    const honeypot = form.find('input[name="bot-field"]')
    expect(honeypot).toHaveLength(1)
    expect(honeypot.attr('tabindex')).toBe('-1')
    expect(honeypot.attr('autocomplete')).toBe('off')
    expect(honeypot.closest('[aria-hidden="true"]')).toHaveLength(1)
  })

  it('asks for name, email, company and message, each with a label', () => {
    const fields = [
      { name: 'name', tag: 'input', required: true },
      { name: 'email', tag: 'input', required: true },
      { name: 'company', tag: 'input', required: false },
      { name: 'message', tag: 'textarea', required: true },
    ]
    for (const { name, tag, required } of fields) {
      const field = form.find(`${tag}[name="${name}"]`)
      expect(field, name).toHaveLength(1)
      const id = field.attr('id')
      expect(id, name).toBeTruthy()
      expect(form.find(`label[for="${id}"]`).text().trim(), name).not.toBe('')
      expect(field.is('[required]'), name).toBe(required)
    }
    expect(form.find('input[name="email"]').attr('type')).toBe('email')
  })

  it('gives each required field an error message slot it is described by', () => {
    form.find('[required]').each((_, el) => {
      const describedBy = page(el).attr('aria-describedby') ?? ''
      const errorSlot = describedBy
        .split(/\s+/)
        .map((id) => page(`#${id}`))
        .find((node) => node.is('[data-error-for]'))
      expect(errorSlot, page(el).attr('name')).toBeTruthy()
    })
  })

  it('has a live region that announces validation errors', () => {
    expect(form.find('[role="alert"], [aria-live="assertive"]')).toHaveLength(1)
  })

  it('has a submit button', () => {
    expect(form.find('button[type="submit"]').text().trim()).not.toBe('')
  })

  it('sends people to the success page after submitting', () => {
    expect(form.attr('action')).toBe('/contact/thanks/')
  })
})

describe('/contact/thanks', () => {
  const page = loadPage('/contact/thanks')

  it('confirms the message was sent and does not offer the form again', () => {
    expect(page('h1').text()).toMatch(/thank/i)
    expect(page('form')).toHaveLength(0)
  })

  it('is kept out of search results and the sitemap', () => {
    expect(page('meta[name="robots"]').attr('content')).toContain('noindex')
    const sitemap = readDistFile('sitemap-0.xml')
    expect(sitemap).toContain('/contact/</loc>')
    expect(sitemap).not.toContain('/contact/thanks')
  })
})
