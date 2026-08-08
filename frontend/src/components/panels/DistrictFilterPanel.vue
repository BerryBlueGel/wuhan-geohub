<template>
  <div class="district-filter-panel" :class="{ 'district-filter-panel--mobile': isMobile }">
    <button class="dfp-toggle" @click="expanded = !expanded" :aria-expanded="expanded">
      <span class="dfp-toggle-label">
        <span class="dfp-toggle-dot" :style="{ background: selectedCount > 0 ? '#1a73e8' : '#ccc' }"></span>
        区县筛选
        <span class="dfp-toggle-count">{{ selectedCount }}/13</span>
      </span>
      <svg
        class="dfp-chevron"
        :class="{ 'dfp-chevron--open': expanded }"
        width="12" height="12" viewBox="0 0 12 12"
      >
        <path d="M3 5l3 3 3-3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>
      </svg>
    </button>

    <div v-if="expanded" class="dfp-body">
      <!-- Group action buttons -->
      <div class="dfp-actions">
        <button class="dfp-btn dfp-btn--all" @click="handleSelectAll">全选</button>
        <button class="dfp-btn dfp-btn--clear" @click="handleClear">清空</button>
        <button class="dfp-btn dfp-btn--center" @click="handleCenter">中心城区</button>
        <button class="dfp-btn dfp-btn--suburb" @click="handleSuburban">远城区</button>
      </div>

      <!-- District list -->
      <div class="dfp-groups" @wheel.stop @touchmove.stop>
        <!-- 中心城区 -->
        <div class="dfp-group">
          <div class="dfp-group-label">中心城区</div>
          <label
            v-for="adcode in centerList"
            :key="adcode"
            class="dfp-item"
            :class="{ 'dfp-item--selected': isSelected(adcode) }"
          >
            <input
              type="checkbox"
              :checked="isSelected(adcode)"
              @change="handleToggle(adcode)"
            />
            <span
              class="dfp-color"
              :style="{ background: getDistrictColor(adcode) }"
            ></span>
            <span class="dfp-name">{{ getDistrictName(adcode) }}</span>
            <button
              class="dfp-zoom-btn"
              title="定位到{{ getDistrictName(adcode) }}"
              @click.stop="handleZoomTo(adcode)"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <circle cx="4" cy="4" r="3" stroke="currentColor" stroke-width="1.5"/>
                <line x1="6.5" y1="6.5" x2="9" y2="9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
            </button>
          </label>
        </div>

        <!-- 远城区 -->
        <div class="dfp-group">
          <div class="dfp-group-label">远城区</div>
          <label
            v-for="adcode in suburbanList"
            :key="adcode"
            class="dfp-item"
            :class="{ 'dfp-item--selected': isSelected(adcode) }"
          >
            <input
              type="checkbox"
              :checked="isSelected(adcode)"
              @change="handleToggle(adcode)"
            />
            <span
              class="dfp-color"
              :style="{ background: getDistrictColor(adcode) }"
            ></span>
            <span class="dfp-name">{{ getDistrictName(adcode) }}</span>
            <button
              class="dfp-zoom-btn"
              :title="'定位到' + getDistrictName(adcode)"
              @click.stop="handleZoomTo(adcode)"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <circle cx="4" cy="4" r="3" stroke="currentColor" stroke-width="1.5"/>
                <line x1="6.5" y1="6.5" x2="9" y2="9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
            </button>
          </label>
        </div>
      </div>

      <!-- Sync toggle -->
      <div class="dfp-sync">
        <label class="dfp-sync-label">
          <input
            type="checkbox"
            :checked="mapStore.syncDistrictFilterToPoi"
            @change="handleSyncToggle"
          />
          <span class="dfp-sync-text">同步筛选 POI 和统计</span>
        </label>
        <span class="dfp-sync-hint">开启后 POI、图例和图表按区县联动</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useMapStore } from '@/stores/mapStore'
import {
  CENTER_DISTRICTS,
  SUBURBAN_DISTRICTS,
  getDistrictColor,
  getDistrictName,
} from '@/utils/colors'

const props = defineProps<{
  isMobile?: boolean
}>()

const emit = defineEmits<{
  'zoom-to': [adcode: string]
  'filter-change': [codes: string[]]
}>()

const mapStore = useMapStore()
const expanded = ref(false)

const centerList = CENTER_DISTRICTS
const suburbanList = SUBURBAN_DISTRICTS

const selectedCount = computed(() => mapStore.selectedDistrictCodes.length)

function isSelected(adcode: string): boolean {
  return mapStore.selectedDistrictCodes.includes(adcode)
}

function handleToggle(adcode: string) {
  mapStore.toggleDistrict(adcode)
  emit('filter-change', mapStore.selectedDistrictCodes)
}

function handleSelectAll() {
  mapStore.selectAllDistricts()
  emit('filter-change', mapStore.selectedDistrictCodes)
}

function handleClear() {
  mapStore.clearDistrictFilter()
  emit('filter-change', mapStore.selectedDistrictCodes)
}

function handleCenter() {
  mapStore.selectCenterDistricts()
  emit('filter-change', mapStore.selectedDistrictCodes)
}

function handleSuburban() {
  mapStore.selectSuburbanDistricts()
  emit('filter-change', mapStore.selectedDistrictCodes)
}

function handleZoomTo(adcode: string) {
  emit('zoom-to', adcode)
}

function handleSyncToggle() {
  mapStore.setSyncDistrictFilterToPoi(!mapStore.syncDistrictFilterToPoi)
}
</script>

<style scoped>
.district-filter-panel {
  background: #fff;
  border-radius: 6px;
  overflow: hidden;
  /* Prevent sidebar flex container from shrinking this panel */
  flex: 0 0 auto;
  min-height: 0;
}

.dfp-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
  color: #0a1628;
  flex-shrink: 0;
}

.dfp-toggle:hover {
  background: #f8f9fb;
}

.dfp-toggle-label {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dfp-toggle-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dfp-toggle-count {
  font-size: 10px;
  color: #888;
  font-weight: 400;
}

.dfp-chevron {
  transition: transform 0.2s;
  color: #888;
}

.dfp-chevron--open {
  transform: rotate(180deg);
}

.dfp-body {
  border-top: 1px solid #eef2f7;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  max-height: clamp(260px, 52vh, 460px);
  overflow: hidden;
}

.dfp-actions {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  flex: 0 0 auto;
}

.dfp-btn {
  font-size: 10px;
  padding: 3px 7px;
  border: 1px solid #d0d5dd;
  border-radius: 4px;
  background: #fff;
  color: #555;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.dfp-btn:hover {
  background: #eef2f7;
  color: #0a1628;
}

.dfp-btn--all:hover { border-color: #1a73e8; color: #1a73e8; }
.dfp-btn--clear:hover { border-color: #e74c3c; color: #e74c3c; }
.dfp-btn--center:hover { border-color: #4DAF4A; color: #4DAF4A; }
.dfp-btn--suburb:hover { border-color: #FF7F00; color: #FF7F00; }

.dfp-groups {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-gutter: stable;
  overscroll-behavior: contain;
  touch-action: pan-y;
}

.dfp-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dfp-group-label {
  font-size: 10px;
  font-weight: 700;
  color: #aaa;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 2px 0;
  border-bottom: 1px solid #f0f4f8;
  margin-bottom: 2px;
}

.dfp-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: #333;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 3px;
  transition: background 0.15s;
}

.dfp-item:hover {
  background: #f0f4f8;
}

.dfp-item--selected {
  background: #e8f0fe;
}

.dfp-item input[type="checkbox"] {
  cursor: pointer;
  width: 12px;
  height: 12px;
}

.dfp-color {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dfp-name {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dfp-zoom-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: #bbb;
  padding: 1px;
  display: flex;
  align-items: center;
  opacity: 0;
  transition: opacity 0.15s, color 0.15s;
}

.dfp-item:hover .dfp-zoom-btn {
  opacity: 1;
}

.dfp-zoom-btn:hover {
  color: #1a73e8;
}

.dfp-sync {
  border-top: 1px solid #eef2f7;
  padding-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 0 0 auto;
}

.dfp-sync-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: #555;
  cursor: pointer;
}

.dfp-sync-label input {
  width: 12px;
  height: 12px;
  cursor: pointer;
}

.dfp-sync-text {
  font-weight: 500;
}

.dfp-sync-hint {
  font-size: 9px;
  color: #bbb;
  padding-left: 18px;
}

/* Mobile: same layout but shorter max-height */
.district-filter-panel--mobile .dfp-body {
  max-height: 38vh;
}

.district-filter-panel--mobile .dfp-item {
  padding: 4px 6px;
}

.district-filter-panel--mobile .dfp-btn {
  font-size: 11px;
  padding: 4px 8px;
}
</style>
