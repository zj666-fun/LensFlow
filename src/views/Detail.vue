<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePostStore } from '@/stores/post'
import { getPostDetail } from '@/api/post'
import type { Post } from '@/api/post'
import ProgressiveImage from '@/components/ProgressiveImage.vue'

const route = useRoute()
const router = useRouter()
const store = usePostStore()

const post = ref<Post | null>(null)
const loading = ref(true)

async function loadPost(id: string) {
  loading.value = true
  try {
    post.value = await getPostDetail(id)
  } finally {
    loading.value = false
  }
}

// 首次加载 + 路由参数变化时重新加载
loadPost(route.params.id as string)
watch(() => route.params.id, (newId) => {
  if (newId) loadPost(newId as string)
})

function goBack() {
  router.back()
}

function handleLike() {
  if (post.value) {
    post.value.liked = !post.value.liked
    post.value.likes += post.value.liked ? 1 : -1
    store.toggleLike(post.value.id)
  }
}

function handleFavorite() {
  if (post.value) {
    store.toggleFavorite(post.value.id, post.value)
  }
}
</script>

<template>
  <div class="detail-page">
    <!-- Nav bar -->
    <nav class="detail-nav">
      <button class="nav-back" @click="goBack">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <span class="nav-title">作品详情</span>
      <div class="nav-spacer" />
    </nav>

    <!-- Loading -->
    <div v-if="loading" class="detail-loading">
      <div class="loading-spinner" />
    </div>

    <!-- Content -->
    <div v-else-if="post" class="detail-content">
      <div class="image-wrapper">
        <ProgressiveImage
          :src="post.imageUrl"
          :thumb="post.thumbUrl"
          :alt="post.title"
          :aspect-ratio="post.width / post.height"
          class="detail-image"
        />
      </div>

      <div class="detail-info">
        <div class="info-header">
          <div class="author-section">
            <img :src="post.avatar" :alt="post.author" class="author-avatar" />
            <div>
              <p class="author-name">{{ post.author }}</p>
              <p class="author-title">{{ post.authorTitle }}</p>
            </div>
          </div>

          <div class="action-buttons">
            <button class="action-btn" @click="handleLike">
              <svg width="20" height="20" viewBox="0 0 24 24" :fill="post.liked ? '#ff4757' : 'none'" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78l1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
              <span>{{ post.likes }}</span>
            </button>
            <button
              class="action-btn"
              :class="{ 'is-active': store.favorites.has(post.id) }"
              @click="handleFavorite"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" :fill="store.favorites.has(post.id) ? '#6C5CE7' : 'none'" stroke="currentColor" stroke-width="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            </button>
          </div>
        </div>

        <p class="info-description">{{ post.description }}</p>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.detail-page {
  min-height: 100vh;
  background: #fff;
}

.detail-nav {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  padding: 0 var(--spacing-md);
  height: 56px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.nav-back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: var(--bg-primary);
  color: var(--text-primary);
  cursor: pointer;
  transition: background var(--transition-fast);

  &:hover {
    background: #e5e5e5;
  }
}

.nav-title {
  flex: 1;
  text-align: center;
  font-weight: 600;
  font-size: 1rem;
}

.nav-spacer {
  width: 36px;
}

.detail-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 50vh;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--bg-primary);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.detail-content {
  max-width: 900px;
  margin: 0 auto;
}

.image-wrapper {
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.detail-image {
  display: block;
  width: 100%;
  overflow: hidden;

  :deep(img) {
    object-fit: contain !important;
  }
}

.detail-info {
  padding: var(--spacing-lg);
}

.info-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--spacing-lg);
}

.author-section {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.author-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
}

.author-name {
  font-weight: 600;
  font-size: 0.95rem;
}

.author-title {
  font-size: 0.8rem;
  color: var(--text-muted);
  margin-top: 2px;
}

.action-buttons {
  display: flex;
  gap: var(--spacing-md);
}

.action-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius-md);
  background: var(--bg-primary);
  color: var(--text-primary);
  cursor: pointer;
  transition: all var(--transition-fast);

  span {
    font-size: 0.75rem;
    font-weight: 600;
  }

  &:hover {
    background: #e5e5e5;
  }

  &.is-active svg {
    color: var(--color-primary);
  }
}

.info-description {
  font-size: 0.95rem;
  line-height: 1.7;
  color: var(--text-secondary);
}
</style>
