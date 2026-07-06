<script setup lang="ts">
import { ref, computed } from 'vue'

const props = defineProps<{
  src: string
  thumb: string
  alt: string
  aspectRatio?: number
}>()

const imgReady = ref(false)
const highResFailed = ref(false)
const thumbFailed = ref(false)

const fallbackHue = computed(() => {
  let hash = 0
  for (let i = 0; i < props.src.length; i++) {
    hash = props.src.charCodeAt(i) + ((hash << 5) - hash)
  }
  return Math.abs(hash) % 360
})

function onHighResLoad() {
  imgReady.value = true
}

function onHighResError() {
  highResFailed.value = true
}

function onThumbError() {
  thumbFailed.value = true
}
</script>

<template>
  <div class="progressive-image" :style="{ aspectRatio: aspectRatio || 0.75 }">
    <!-- Fallback gradient (always behind, visible while loading) -->
    <div
      class="image-fallback"
      :style="{
        background: `linear-gradient(135deg, hsl(${fallbackHue},60%,55%), hsl(${(fallbackHue + 40) % 360},50%,40%))`,
      }"
    >
      <span class="fallback-icon">
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="1.5">
          <rect x="4" y="6" width="32" height="28" rx="3"/>
          <circle cx="13" cy="16" r="4"/>
          <path d="M4 28l8-8 6 6 8-8 10 10"/>
        </svg>
      </span>
    </div>

    <!-- Thumbnail placeholder -->
    <img
      v-if="!thumbFailed"
      :src="thumb"
      :alt="alt"
      class="image-thumb"
      :class="{ hidden: imgReady || highResFailed }"
      @error="onThumbError"
    />

    <!-- Full image (v-lazy: loads only when in viewport) -->
    <img
      v-lazy="src"
      :alt="alt"
      class="image-full"
      :class="{ visible: imgReady }"
      @load="onHighResLoad"
      @error="onHighResError"
    />
  </div>
</template>

<style lang="scss" scoped>
.progressive-image {
  position: relative;
  overflow: hidden;
  background: #f0f0f0;
}

.image-fallback {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.fallback-icon {
  opacity: 0.5;
}

.image-thumb {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(20px);
  transform: scale(1.1);
  transition: opacity 0.5s ease;

  &.hidden {
    opacity: 0;
  }
}

.image-full {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 0.5s ease;

  &.visible {
    opacity: 1;
  }
}
</style>
