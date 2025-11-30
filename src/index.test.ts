import { describe, it, expect } from 'bun:test'
import app from './index'

describe('OpenAPI Documentation', () => {
  it('OpenAPIドキュメントを取得できる', async () => {
    const res = await app.request('/api/v1/docs')

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.openapi).toBe('3.0.3')
    expect(json.info.title).toBe('Sample API for Testing')
    expect(json).toHaveProperty('paths')
    expect(json).toHaveProperty('components')
  })
})

describe('Error Handling', () => {
  it('存在しないエンドポイントで404エラー', async () => {
    const res = await app.request('/api/v1/nonexistent')

    expect(res.status).toBe(404)
    const json = await res.json()
    expect(json.code).toBe('NOT_FOUND')
  })
})
