<template>
  <div class="map-legend">
    <h4 class="legend-title">图例</h4>
    <div class="legend-list">
      <label
        v-for="cat in categories"
        :key="cat.id"
        class="legend-item"
        :class="{ 'legend-item-disabled': !enabledIds.has(cat.id) }"
      >
        <input
          type="checkbox"
          :checked="enabledIds.has(cat.id)"
          @change="() => toggleCategory(cat.id)"
        />
        <span class="legend-dot" :style="{ background: cat.color }"></span>
        <span class="legend-name">{{ cat.name }}</span>
        <span class="legend-count">{{ cat.count ?? '' }}</span>
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { poiApi } from '@/api/modules/pois'
import { useMapStore } from '@/stores/mapStore'

const mapStore = useMapStore()
const enabledIds = ref(new Set<number>([1, 2, 3, 4, 5]))

interface CatEntry {
  id: number
  name: string
  color: string
  count?: number
}

defineProps<{
  categories?: CatEntry[]
}>()

const categories = ref<CatEntry[]>([
  { id: 1, name: '教育', color: '#4A90D9' },
  { id: 2, name: '医疗', color: '#E8553D' },
  { id: 3, name: '商业', color: '#F39C12' },
  { id: 4, name: '交通', color: '#8E44AD' },
  { id: 5, name: '文旅', color: '#27AE60' },
])

onMounted(async () => {
  try {
    const stats = await (poiApi as any).listCategories()
    if (Array.isArray(stats)) {
      categories.value = stats.map((s: any) => ({
        id: s.id || s.categoryId,
        name: s.name || s.categoryName,
        color: s.color || s.categoryColor || '#3388ff',
        count: s.count,
      }))
    }
  } catch {}
})

function toggleCategory(id: number) {
  if (enabledIds.value.has(id)) {
    enabledIds.value.delete(id)
  } else {
    enabledIds.value.add(id)
  }
  mapStore.setSelectedCategories([...enabledIds.value])
}
</script>

<style scoped>
.map-legend {
  background: #fff;
  border-radius: 6px;
  padding: 10px 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.legend-title {
  font-size: 12px;
  font-weight: 700;
  color: #333;
  margin: 0 0 6px;
  text-transform: uppercase;
}

.legend-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  font-size: 12px;
  padding: 2px 0;
}

.legend-item-disabled .legend-name {
  color: #bbb;
  text-decoration: line-through;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-name {
  flex: 1;
}

.legend-count {
  color: #999;
  font-size: 11px;
}
</style>
