<script setup lang="ts">
import { computed } from 'vue'
import { usePostStore } from '@/stores/post'
import { useVirtualList } from '@/composables/useVirtualList'
import ProgressiveImage from '@/components/ProgressiveImage.vue'

const store = usePostStore()

const favoritePosts = computed(() =>
  Array.from(store.favoritePostsMap.values()),
)

const ITEM_HEIGHT = 220

const { containerRef, visibleItems, totalHeight, offsetY } = useVirtualList(
  favoritePosts,
  { itemHeight: ITEM_HEIGHT, overscan: 5 },
)

function handleRemove(postId: string) {
  store.toggleFavorite(postId)
}
</script>

<template>
  <div class="profile-page">
    <!-- Header -->
    <header class="profile-header">
      <div class="header-content">
        <router-link to="/" class="nav-back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </router-link>
        <h1>我的灵感集</h1>
        <span class="count">共 {{ favoritePosts.length }} 组作品</span>
      </div>
    </header>

    <!-- Virtual List -->
    <div v-if="favoritePosts.length > 0" ref="containerRef" class="virtual-container">
      <div class="virtual-total" :style="{ height: totalHeight + 'px' }">
        <div class="virtual-visible" :style="{ transform: `translateY(${offsetY}px)` }">
          <div
            v-for="item in visibleItems"
            :key="item.data.id"
            class="favorite-item"
            :style="{ height: ITEM_HEIGHT + 'px' }"
            @click="$router.push(`detail/${item.data.id}`)"
          >
            <div class="item-image">
              <ProgressiveImage
                :src="item.data.imageUrl"
                :thumb="item.data.thumbUrl"
                :alt="item.data.title"
                :aspect-ratio="item.data.width / item.data.height"
              />
            </div>
            <div class="item-info">
              <div>
                <p class="item-author">{{ item.data.author }}</p>
                <p class="item-title">{{ item.data.title }}</p>
                <p class="item-likes">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78l1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                  </svg>
                  {{ item.data.likes }}
                </p>
              </div>
              <button class="remove-btn" @click.stop="handleRemove(item.data.id)">移除</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div v-else class="empty-state">
      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="1.5">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
      </svg>
      <p>还没有收藏作品，去发现灵感吧</p>
      <router-link to="/" class="discover-btn">探索灵感</router-link>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.profile-page {
  min-height: 100vh;
  background: var(--bg-primary);
}

.profile-header {
  background: #fff;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  padding: var(--spacing-md) var(--spacing-lg);
}

.header-content {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);

  h1 {
    font-size: 1.1rem;
    font-weight: 600;
    flex: 1;
  }
}

.nav-back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  color: var(--text-primary);

  &:hover {
    background: var(--bg-primary);
  }
}

.count {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.virtual-container {
  height: calc(100vh - 65px);
  overflow-y: auto;
  padding: var(--spacing-md);
}

.virtual-total {
  position: relative;
}

.favorite-item {
  display: flex;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background: #fff;
  border-radius: var(--radius-md);
  margin-bottom: var(--spacing-md);
  box-shadow: var(--shadow-sm);
}

.item-image {
  width: 160px;
  height: 100%;
  border-radius: var(--radius-sm);
  overflow: hidden;
  flex-shrink: 0;
  background: #f0f0f0;
}

.item-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;

  .item-author {
    font-weight: 600;
    font-size: 0.95rem;
  }

  .item-title {
    font-size: 0.85rem;
    color: var(--text-secondary);
    margin-top: 4px;
  }

  .item-likes {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 0.8rem;
    color: var(--text-muted);
    margin-top: 4px;
  }
}

.remove-btn {
  align-self: flex-end;
  padding: 4px 12px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: var(--radius-full);
  background: transparent;
  font-size: 0.8rem;
  cursor: pointer;
  color: var(--text-secondary);
  transition: all var(--transition-fast);

  &:hover {
    color: var(--color-danger);
    border-color: var(--color-danger);
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 60vh;
  gap: var(--spacing-lg);
  color: var(--text-muted);
}

.discover-btn {
  padding: 10px 28px;
  background: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  font-weight: 500;
  transition: background var(--transition-fast);

  &:hover {
    background: var(--color-primary-light);
  }
}
</style>
