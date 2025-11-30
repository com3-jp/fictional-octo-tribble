import { OpenAPIHono } from '@hono/zod-openapi'
import {
  getPostsRoute,
  createPostRoute,
  getPostByIdRoute,
  updatePostRoute,
  deletePostRoute,
  getPostCommentsRoute,
  createCommentRoute,
} from './routes'
import { inMemoryPostRepository } from './repository'
import { sqlitePostRepository } from './sqlite-repository'
import { inMemoryUserRepository } from '../users/repository'
import { sqliteUserRepository } from '../users/sqlite-repository'
import { createPost, createComment, updatePost } from '../../domain/posts'

// 環境変数でリポジトリを切り替え（デフォルト: sqlite）
const useInMemory = process.env.DATABASE_TYPE === 'memory'
const postRepository = useInMemory ? inMemoryPostRepository : sqlitePostRepository
const userRepository = useInMemory ? inMemoryUserRepository : sqliteUserRepository

const postsApp = new OpenAPIHono()

// デモ用の認証済みユーザーID（実際には認証ミドルウェアから取得）
const DEMO_USER_ID = '550e8400-e29b-41d4-a716-446655440000'

// 投稿一覧取得
postsApp.openapi(getPostsRoute, async (c) => {
  const { page = '1', limit = '20', authorId, tags, publishedAfter } = c.req.valid('query')

  const result = await postRepository.findAll({
    page: parseInt(page, 10),
    limit: parseInt(limit, 10),
    authorId,
    tags: tags ? tags.split(',').map(t => t.trim()) : undefined,
    publishedAfter,
  })

  return c.json(result, 200)
})

// 投稿作成
postsApp.openapi(createPostRoute, async (c) => {
  const body = c.req.valid('json')

  const newPost = createPost({
    title: body.title,
    content: body.content,
    authorId: DEMO_USER_ID,
    status: body.status,
    tags: body.tags,
  })

  await postRepository.save(newPost)
  return c.json(newPost, 201)
})

// 投稿詳細取得
postsApp.openapi(getPostByIdRoute, async (c) => {
  const { postId } = c.req.valid('param')
  const { include } = c.req.valid('query')
  const post = await postRepository.findById(postId)

  if (!post) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定された投稿が見つかりません',
    }, 404)
  }

  // includeパラメータの処理
  const includeFields = include ? include.split(',').map(s => s.trim()) : []
  const result: Record<string, unknown> = { ...post }

  if (includeFields.includes('author')) {
    const author = await userRepository.findById(post.authorId)
    result.author = author
  }

  if (includeFields.includes('comments')) {
    const comments = await postRepository.getCommentsByPostId(postId)
    result.comments = comments
  }

  const commentCount = await postRepository.countComments(postId)
  result.commentCount = commentCount

  return c.json(result, 200)
})

// 投稿更新
postsApp.openapi(updatePostRoute, async (c) => {
  const { postId } = c.req.valid('param')
  const body = c.req.valid('json')
  const post = await postRepository.findById(postId)

  if (!post) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定された投稿が見つかりません',
    }, 404)
  }

  const updatedPost = updatePost(post, {
    title: body.title,
    content: body.content,
    status: body.status,
    tags: body.tags,
  })

  await postRepository.save(updatedPost)
  return c.json(updatedPost, 200)
})

// 投稿削除
postsApp.openapi(deletePostRoute, async (c) => {
  const { postId } = c.req.valid('param')
  const post = await postRepository.findById(postId)

  if (!post) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定された投稿が見つかりません',
    }, 404)
  }

  await postRepository.delete(postId)
  return c.body(null, 204)
})

// コメント一覧取得
postsApp.openapi(getPostCommentsRoute, async (c) => {
  const { postId } = c.req.valid('param')
  const { page = '1', limit = '20' } = c.req.valid('query')

  const post = await postRepository.findById(postId)
  if (!post) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定された投稿が見つかりません',
    }, 404)
  }

  const result = await postRepository.findComments(postId, {
    page: parseInt(page, 10),
    limit: parseInt(limit, 10),
  })

  return c.json(result, 200)
})

// コメント投稿
postsApp.openapi(createCommentRoute, async (c) => {
  const { postId } = c.req.valid('param')
  const body = c.req.valid('json')

  const post = await postRepository.findById(postId)
  if (!post) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定された投稿が見つかりません',
    }, 404)
  }

  const newComment = createComment({
    postId,
    authorId: DEMO_USER_ID,
    content: body.content,
  })

  await postRepository.saveComment(newComment)
  return c.json(newComment, 201)
})

export default postsApp

