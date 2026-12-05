import { createRequire } from 'node:module'

import { describe, expect, it } from 'vitest'

import { recordMigration } from './record-migration'

const require = createRequire(import.meta.url)
const createTestimonial = require('../../contentful/content-types/0004-create-testimonial.cjs')

describe('0004-create-testimonial migration', () => {
  const { migration, types } = recordMigration()
  createTestimonial(migration)
  const testimonial = types.testimonial!

  it('creates the testimonial content type, listed by the person’s name', () => {
    expect(testimonial.created).toBe(true)
    expect(testimonial.props.name).toBe('Testimonial')
    expect(testimonial.props.displayField).toBe('personName')
  })

  it('requires the quote, the person’s name and role', () => {
    expect(testimonial.fields.quote).toMatchObject({ type: 'Text', required: true })
    expect(testimonial.fields.personName).toMatchObject({ type: 'Symbol', required: true })
    expect(testimonial.fields.personRole).toMatchObject({ type: 'Symbol', required: true })
  })

  it('requires a Client', () => {
    expect(testimonial.fields.client).toMatchObject({ type: 'Link', linkType: 'Entry', required: true })
    expect(testimonial.fields.client!.validations).toContainEqual({ linkContentType: ['client'] })
  })

  it('may link to a Case Study', () => {
    expect(testimonial.fields.caseStudy).toMatchObject({ type: 'Link', linkType: 'Entry' })
    expect(testimonial.fields.caseStudy!.required).not.toBe(true)
    expect(testimonial.fields.caseStudy!.validations).toContainEqual({ linkContentType: ['caseStudy'] })
  })

  it('tells editors the section needs at least three published Testimonials', () => {
    expect(String(testimonial.props.description)).toMatch(/at least three/i)
  })

  it('changes no other content type', () => {
    expect(Object.keys(types)).toEqual(['testimonial'])
  })
})
