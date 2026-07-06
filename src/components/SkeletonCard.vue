<script setup lang="ts">
import { ElSkeleton, ElSkeletonItem } from 'element-plus'
import 'element-plus/es/components/skeleton/style/css'

defineProps<{
  aspectRatio?: number
}>()
</script>

<template>
  <el-skeleton animated class="skeleton-card">
    <template #template>
      <el-skeleton-item
        variant="image"
        class="skeleton-image"
        :style="{ aspectRatio: aspectRatio ?? 0.7 }"
      />
      <div class="skeleton-content">
        <el-skeleton-item variant="text" style="width: 60%;height: 300px;" />
        
      </div>
    </template>
  </el-skeleton>
</template>

<style lang="scss" scoped>
.skeleton-card {
  border-radius: var(--radius-md);
  overflow: hidden;
  background: #fff;
  box-shadow: var(--shadow-sm);
  padding: 0;
}

.skeleton-image {
  width: 100%;
}

.skeleton-content {
  padding: var(--spacing-md);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>
