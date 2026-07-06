<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { usePostStore } from '@/stores/post'
import type { Post } from '@/api/post'

const router = useRouter()

const store = usePostStore()

const featured = ref<Post[]>([])
const boxRef = ref<HTMLDivElement | null>(null)
const currentIndex = ref(1)       // 1-based, pointing at first real slide
const totalReal = computed(() => featured.value.length)
const totalSlides = computed(() => totalReal.value + 2)  // with two clones

function goDetail(id: string) {
  router.push(`/detail/${id}`)
}

let timer: ReturnType<typeof setInterval> | null = null

// Build slides array: [last clone, ...real, first clone]
const slides = computed(() => {
  if (featured.value.length === 0) return []
  return [
    featured.value[featured.value.length - 1],
    ...featured.value,
    featured.value[0],
  ]
})

function moveTo(i: number) {
  if (!boxRef.value) return
  boxRef.value.style.transform = `translateX(-${i}00%)`
}

function goRight() {
  currentIndex.value++
  moveTo(currentIndex.value)

  if (currentIndex.value >= totalSlides.value - 1) {
    setTimeout(() => {
      if (!boxRef.value) return
      boxRef.value.style.transition = 'none'
      currentIndex.value = 1
      moveTo(currentIndex.value)
      // Force reflow so the next transition works
      void boxRef.value.offsetWidth
      boxRef.value.style.transition = 'transform 0.4s ease'
    }, 400)
  }
}

function goLeft() {
  currentIndex.value--
  moveTo(currentIndex.value)

  if (currentIndex.value <= 0) {
    setTimeout(() => {
      if (!boxRef.value) return
      boxRef.value.style.transition = 'none'
      currentIndex.value = totalReal.value
      moveTo(currentIndex.value)
      void boxRef.value.offsetWidth
      boxRef.value.style.transition = 'transform 0.4s ease'
    }, 400)
  }
}

function goTo(idx: number) {
  // idx is the dot index (0-based real slide)
  currentIndex.value = idx + 1
  if (!boxRef.value) return
  boxRef.value.style.transition = 'transform 0.4s ease'
  moveTo(currentIndex.value)
}

// Auto-play
function startAuto() {
  stopAuto()
  timer = setInterval(goRight, 4000)
}

function stopAuto() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

// Which dot is active (maps currentIndex to real slide index)
const activeDot = computed(() => {
  if (currentIndex.value <= 0) return totalReal.value - 1
  if (currentIndex.value >= totalSlides.value - 1) return 0
  return currentIndex.value - 1
})

// Reactively set featured from store, and start carousel on first load.
// Watch `posts.length` (not the array ref) because the store mutates the
// array in place via push(), which keeps the same reference — a plain
// watch on store.posts would never fire after the first push.
watch(() => store.posts.length, () => {
  if (store.posts.length > 0 && featured.value.length === 0) {
    featured.value = store.posts.slice(0, 6)
    // Initial position: first real slide (index 1)
    setTimeout(() => moveTo(1), 0)
    startAuto()
  }
}, { immediate: true })

onUnmounted(() => {
  stopAuto()
})
</script>

<template>
  <div
    v-if="slides.length > 0"
    class="hero-banner"
    @mouseenter="stopAuto"
    @mouseleave="startAuto"
  >
    <div class="hero-viewport">
      <!-- Sliding track -->
      <div ref="boxRef" class="hero-track">
        <div
          v-for="(slide, i) in slides"
          :key="i"
          class="hero-slide"
          :style="{ backgroundImage: `url(${slide.imageUrl})` }"
          @click="goDetail(slide.id)"
        >
          <div class="hero-overlay">
            <h2 class="hero-title">{{ slide.title }}</h2>
            <p class="hero-author">{{ slide.author }} · {{ slide.category }}</p>
          </div>
        </div>
      </div>

      <!-- Arrows -->
      <button class="hero-arrow hero-arrow-left" @click="goLeft">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <button class="hero-arrow hero-arrow-right" @click="goRight">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
      </button>

      <!-- Dots -->
      <div class="hero-dots">
        <span
          v-for="(_, idx) in totalReal"
          :key="idx"
          class="hero-dot"
          :class="{ active: idx === activeDot }"
          @click="goTo(idx)"
        />
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.hero-banner {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: 0 var(--spacing-lg);
}

.hero-viewport {
  position: relative;
  overflow: hidden;
  border-radius: 12px;
  margin-top: var(--spacing-md);
  aspect-ratio: 2.5 / 1;

  @media (max-width: 768px) {
    aspect-ratio: 16 / 9;
  }
}

.hero-track {
  display: flex;
  width: 100%;
  height: 100%;
  transform: translateX(-100%);
  transition: transform 0.4s ease;
}

.hero-slide {
  flex: 0 0 100%;
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
  background-color: #1f2937; /* shown if backgroundImage fails to load */
  position: relative;
  cursor: pointer;
}

.hero-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 40px 24px 24px;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.5));

  @media (max-width: 768px) {
    padding: 30px 16px 16px;
  }
}

.hero-title {
  color: #fff;
  font-size: 1.4rem;
  font-weight: 700;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);

  @media (max-width: 768px) {
    font-size: 1.1rem;
  }
}

.hero-author {
  color: rgba(255, 255, 255, 0.85);
  font-size: 0.85rem;
  margin-top: 6px;
}

/* — Arrows — */
.hero-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 2;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(4px);
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;

  &:hover {
    background: rgba(255, 255, 255, 0.35);
  }
}

.hero-arrow-left {
  left: 12px;
}

.hero-arrow-right {
  right: 12px;
}

/* — Dots — */
.hero-dots {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  z-index: 2;
}

.hero-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  transition: background 0.2s, width 0.2s;

  &.active {
    background: #fff;
    width: 20px;
    border-radius: 4px;
  }
}
</style>
