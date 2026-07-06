import request from '@/utils/request'

// 作品数据类型（数据契约由 api 层定义，store / 组件消费）
export interface Post {
  id: string
  title: string
  author: string
  authorTitle: string
  avatar: string
  imageUrl: string
  thumbUrl: string
  width: number
  height: number
  likes: number
  liked: boolean
  description: string
  category: string
}

export interface PostListResponse {
  list: Post[]
  total: number
  hasMore: boolean
}

export interface PostListParams {
  page: number
  pageSize: number
  keyword?: string
  category?: string
}

export interface PostActionResult {
  code: number
  message: string
}

// 获取作品列表（分页瀑布流）
export function getPosts(params: PostListParams) {
  return request.get('/posts', { params }) as unknown as Promise<PostListResponse>
}

// 获取作品详情
export function getPostDetail(id: string) {
  return request.get(`/posts/${id}`) as unknown as Promise<Post>
}

// 点赞
export function likePost(id: string) {
  return request.post(`/posts/${id}/like`) as unknown as Promise<PostActionResult>
}

// 收藏
export function favoritePost(id: string) {
  return request.post(`/posts/${id}/favorite`) as unknown as Promise<PostActionResult>
}
