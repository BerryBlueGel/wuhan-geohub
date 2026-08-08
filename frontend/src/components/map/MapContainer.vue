<template>
  <div class="map-container" ref="mapContainerRef">
    <div class="map-element" ref="mapElementRef"></div>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useMap } from '@/composables/useMap'

const mapElementRef = ref<HTMLDivElement | null>(null)
const mapContainerRef = ref<HTMLDivElement | null>(null)

const { map, mapReady, initMap, destroyMap } = useMap()

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (mapElementRef.value) {
    initMap(mapElementRef.value)
  }

  if (mapContainerRef.value) {
    resizeObserver = new ResizeObserver(() => {
      setTimeout(() => map.value?.updateSize(), 100)
    })
    resizeObserver.observe(mapContainerRef.value)
  }

  window.addEventListener('resize', handleWindowResize)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('resize', handleWindowResize)
  destroyMap()
})

function handleWindowResize() {
  setTimeout(() => map.value?.updateSize(), 100)
}
</script>

<style scoped>
.map-container { position: absolute; top: 0; left: 0; width: 100%; height: 100%; overflow: hidden; }
.map-element { width: 100%; height: 100%; }
</style>
