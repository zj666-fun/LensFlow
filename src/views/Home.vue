<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { usePostStore } from '@/stores/post'
import { useInfiniteScroll } from '@/composables/useInfiniteScroll'
import SkeletonCard from '@/components/SkeletonCard.vue'
import ProgressiveImage from '@/components/ProgressiveImage.vue'
import BackToTop from '@/components/BackToTop.vue'
import HeroBanner from '@/components/HeroBanner.vue'

const router = useRouter()
const store = usePostStore()

const showBackTop = ref(false)
const searchInput = ref('')
const activeCategory = ref('')

const categories = [
  { key: '', label: '全部' },
  { key: '风光', label: '🏔️ 风光' },
  { key: '人像', label: '👤 人像' },
  { key: '街头', label: '🚶 街头' },
  { key: '建筑', label: '🏛️ 建筑' },
  { key: '航拍', label: '🚁 航拍' },
  { key: '纪实', label: '📷 纪实' },
  { key: '夜景', label: '🌙 夜景' },
]

const { sentinelRef } = useInfiniteScroll(() => {
  store.fetchPosts()
})

onMounted(() => {
  store.fetchPosts()
})

function handleScroll() {
  showBackTop.value = window.scrollY > 500
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
})
onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})

function handleSearch() {
  store.applyFilter(searchInput.value.trim(), activeCategory.value)
}

function selectCategory(key: string) {
  activeCategory.value = key === activeCategory.value ? '' : key
  handleSearch()
}

function clearSearch() {
  searchInput.value = ''
  handleSearch()
}

function goDetail(id: string) {
  router.push(`/detail/${id}`)
}
</script>

<template>
  <div class="home-page">
    <!-- Header -->
    <header class="home-header">
      <div class="header-content">
        <div class="logo">
          <span class="logo-icon">
            <svg width="28" height="28" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="22" cy="17" r="6.5" fill="none" stroke="currentColor" stroke-width="1.2"/><line x1="15" y1="15" x2="19" y2="18" stroke="currentColor" stroke-width="1.2"/></svg>
          </span>
          <h1>LensFlow</h1>
        </div>
        <nav class="header-nav">
          <router-link to="/" class="nav-link active">灵感</router-link>
          <router-link to="/profile" class="nav-link">灵感集</router-link>
        </nav>
      </div>
    </header>

    <!-- Search & Filter bar -->
    <div class="filter-bar">
      <div class="search-box">
        <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input
          v-model="searchInput"
          type="text"
          placeholder="搜索作品、作者..."
          class="search-input"
          @keyup.enter="handleSearch"
        />
        <button v-if="searchInput" class="search-clear" @click="clearSearch">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
      <div class="category-tabs">
        <button
          v-for="cat in categories"
          :key="cat.key"
          class="cat-tab"
          :class="{ active: cat.key === activeCategory }"
          @click="selectCategory(cat.key)"
        >
          {{ cat.label }}
        </button>
      </div>
    </div>

    <!-- Hero Banner -->
    <HeroBanner />

    <!-- Waterfall Grid -->
    <main class="waterfall-container">
      <div class="waterfall-grid">
        <div
          v-for="post in store.posts"
          :key="post.id"
          class="waterfall-item"
          @click="goDetail(post.id)"
        >
          <ProgressiveImage
            :src="post.imageUrl"
            :thumb="post.thumbUrl"
            :alt="post.title"
            :aspect-ratio="post.width / post.height"
            class="card-image"
          />
          <div class="card-info">
            <p class="card-title">{{ post.title }}</p>
            <span class="card-category">{{ post.category }}</span>
          </div>
          <div class="card-overlay">
            <div class="card-author">
              <img :src="post.avatar" :alt="post.author" class="author-avatar" />
              <span class="author-name">{{ post.author }}</span>
            </div>
            <div class="card-actions">
              <button
                class="action-btn"
                :class="{ 'is-liked': post.liked }"
                @click.stop="store.toggleLike(post.id)"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" :fill="post.liked ? '#ff4757' : 'none'" stroke="currentColor" stroke-width="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78l1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
                {{ post.likes }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty state -->
      <div v-if="!store.loading && store.posts.length === 0" class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <p>没有找到相关内容</p>
        <button class="empty-reset" @click="clearSearch()">清除筛选</button>
      </div>

      <!-- Skeleton Loading -->
      <div v-if="store.loading && store.posts.length === 0" class="skeleton-grid">
        <SkeletonCard v-for="n in 8" :key="n" :aspect-ratio="n % 3 === 0 ? 0.7 : n % 3 === 1 ? 1.5 : 1.0" />
      </div>

      <!-- Sentinel for infinite scroll -->
      <div ref="sentinelRef" class="scroll-sentinel" />

      <!-- End state -->
      <div v-if="!store.hasMore && store.posts.length > 0" class="end-state">
        <span>— 已经到底了，发现更多精彩 —</span>
      </div>
    </main>

    <BackToTop :visible="showBackTop" />
  </div>
</template>

<style lang="scss" scoped>
.home-page {
  min-height: 100vh;
  background: var(--bg-primary);
}

.home-header {
  position: sticky;
  top: 0;
  z-index: 101;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  height: var(--header-height);
}

.header-content {
  max-width: var(--container-max);
  margin: 0 auto;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--spacing-lg);
}

.logo {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  color: var(--color-primary);

  h1 {
    font-size: 1.25rem;
    font-weight: 700;
    color: var(--text-primary);
  }
}

.header-nav {
  display: flex;
  gap: var(--spacing-md);
}

.nav-link {
  padding: 6px 16px;
  border-radius: var(--radius-full);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-secondary);
  transition: all var(--transition-fast);
  text-decoration: none;

  &:hover {
    background: var(--bg-primary);
    color: var(--text-primary);
  }

  &.active,
  &.router-link-exact-active {
    background: var(--color-primary);
    color: #fff;
  }
}

/* ---- Search & Filter ---- */

.filter-bar {
  position: sticky;
  top: var(--header-height);
  z-index: 100;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  padding: 12px var(--spacing-lg);
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
  max-width: var(--container-max);
  margin: 0 auto;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-primary);
  border-radius: var(--radius-full);
  padding: 8px 16px;
  margin-bottom: 10px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  transition: border-color var(--transition-fast);

  &:focus-within {
    border-color: var(--color-primary);
  }
}

.search-icon {
  color: var(--text-muted);
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 0.9rem;
  color: var(--text-primary);
  outline: none;

  &::placeholder {
    color: var(--text-muted);
  }
}

.search-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: rgba(0, 0, 0, 0.1);
  border-radius: 50%;
  width: 20px;
  height: 20px;
  cursor: pointer;
  color: var(--text-secondary);
  flex-shrink: 0;

  &:hover {
    background: rgba(0, 0, 0, 0.2);
  }
}

.category-tabs {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.cat-tab {
  white-space: nowrap;
  padding: 5px 14px;
  border: none;
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.82rem;
  cursor: pointer;
  transition: all var(--transition-fast);

  &:hover {
    background: var(--bg-primary);
    color: var(--text-primary);
  }

  &.active {
    background: var(--color-primary);
    color: #fff;
  }
}

/* ---- Waterfall ---- */

.waterfall-container {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: var(--spacing-lg);
}

.waterfall-grid {
  column-count: 2;
  column-gap: var(--gap-gutter);

  @media (min-width: 768px) {
    column-count: 3;
  }

  @media (min-width: 1200px) {
    column-count: 4;
  }
}

.waterfall-item {
  break-inside: avoid;
  margin-bottom: var(--gap-gutter);
  border-radius: var(--radius-md);
  overflow: hidden;
  cursor: pointer;
  position: relative;
  background: var(--bg-card);
  box-shadow: var(--shadow-sm);
  transition: transform var(--transition-normal), box-shadow var(--transition-normal);
  transform: translateZ(0);

  &:hover {
    transform: translateY(-4px) translateZ(0);
    box-shadow: var(--shadow-hover);

    .card-overlay {
      opacity: 1;
    }

    .card-info {
      opacity: 0;
    }
  }
}

.card-image {
  display: block;
  width: 100%;
}

.card-info {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 24px var(--spacing-md) var(--spacing-sm);
  background: linear-gradient(transparent 0%, rgba(0, 0, 0, 0.55) 100%);
  transition: opacity var(--transition-normal);
}

.card-title {
  color: #fff;
  font-size: 0.85rem;
  font-weight: 600;
  margin-bottom: 4px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-category {
  display: inline-block;
  padding: 2px 8px;
  background: rgba(255, 255, 255, 0.3);
  border-radius: var(--radius-full);
  color: #fff;
  font-size: 0.7rem;
  backdrop-filter: blur(4px);
}

.card-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: var(--spacing-md);
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.6));
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  opacity: 0;
  transition: opacity var(--transition-normal);
}

.card-author {
  display: flex;
  align-items: center;
  gap: 8px;
}

.author-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.8);
  background: rgba(255, 255, 255, 0.2);
}

.author-name {
  color: #fff;
  font-size: 0.85rem;
  font-weight: 500;
}

.card-actions {
  display: flex;
  gap: var(--spacing-xs);
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border: none;
  border-radius: var(--radius-full);
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 0.8rem;
  cursor: pointer;
  transition: background var(--transition-fast);
  backdrop-filter: blur(4px);

  &:hover {
    background: rgba(255, 255, 255, 0.35);
  }
}

/* ---- Empty & Loading ---- */

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: var(--text-muted);
  gap: 12px;

  p {
    font-size: 0.9rem;
  }
}

.empty-reset {
  padding: 8px 20px;
  border: 1px solid var(--text-muted);
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 0.85rem;

  &:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }
}

.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--gap-gutter);

  @media (min-width: 768px) {
    grid-template-columns: repeat(3, 1fr);
  }

  @media (min-width: 1200px) {
    grid-template-columns: repeat(4, 1fr);
  }
}

.scroll-sentinel {
  height: 1px;
}

.end-state {
  text-align: center;
  padding: var(--spacing-2xl);
  color: var(--text-muted);
  font-size: 0.85rem;
}
</style>
