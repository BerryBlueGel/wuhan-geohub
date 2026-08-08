<template>
  <div class="search-panel">
    <div class="search-input-wrap">
      <svg class="search-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
        <circle cx="7" cy="7" r="5"/>
        <line x1="11" y1="11" x2="15" y2="15"/>
      </svg>
      <input
        ref="inputEl"
        class="search-input"
        type="text"
        :value="keyword"
        placeholder="搜索武汉地名、地址..."
        @input="handleInput"
        @focus="showDropdown = true"
        @keydown.escape="handleClear"
      />
      <button v-if="keyword" class="clear-btn" @click="handleClear" title="清除搜索">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
          <path d="M7 5.586L11.95.636l1.414 1.414L8.414 7l4.95 4.95-1.414 1.414L7 8.414l-4.95 4.95L.636 11.95 5.586 7 .636 2.05 2.05.636 7 5.586z"/>
        </svg>
      </button>
    </div>

    <!-- Dropdown -->
    <div v-if="showDropdown && (keyword || recent.length > 0)" class="search-dropdown">
      <!-- Loading -->
      <div v-if="isSearching" class="dropdown-status">搜索中...</div>

      <!-- Error -->
      <div v-else-if="error" class="dropdown-status dropdown-error">{{ error }}</div>

      <!-- Results -->
      <ul v-else-if="results.length > 0" class="result-list">
        <li
          v-for="(r, i) in results"
          :key="i"
          class="result-item"
          @mousedown.prevent="handleSelect(r)"
        >
          <div class="result-name">{{ r.name }}</div>
          <div class="result-addr">{{ r.address }}</div>
        </li>
      </ul>

      <!-- Empty -->
      <div v-else-if="keyword && !isSearching" class="dropdown-status">
        未找到相关地点
      </div>

      <!-- Recent searches -->
      <div v-if="recent.length > 0 && !keyword" class="recent-section">
        <div class="recent-header">
          <span>最近搜索</span>
          <button class="recent-clear-btn" @click="emit('clear-recent')">清除</button>
        </div>
        <ul class="result-list">
          <li
            v-for="(r, i) in recent"
            :key="'r'+i"
            class="result-item recent-item"
            @mousedown.prevent="handleSelect(r)"
          >
            <div class="result-name">{{ r.name }}</div>
            <div class="result-addr">{{ r.address }}</div>
          </li>
        </ul>
      </div>
    </div>

    <!-- Selected result marker -->
    <div v-if="selected" class="selected-info">
      <span class="selected-name">{{ selected.name }}</span>
      <button class="selected-clear" @click="emit('clear')">✕</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

export interface SearchResultItem {
  name: string
  address: string
  lon: number
  lat: number
  confidence?: number
}

const props = defineProps<{
  keyword: string
  results: SearchResultItem[]
  isSearching: boolean
  selected: SearchResultItem | null
  recent: SearchResultItem[]
  error?: string | null
}>()

const emit = defineEmits<{
  search: [query: string]
  select: [result: SearchResultItem]
  clear: []
  'clear-recent': []
}>()

const inputEl = ref<HTMLInputElement>()
const showDropdown = ref(false)

function handleInput(e: Event) {
  const val = (e.target as HTMLInputElement).value
  showDropdown.value = true
  emit('search', val)
}

function handleSelect(result: SearchResultItem) {
  showDropdown.value = false
  emit('select', result)
}

function handleClear() {
  showDropdown.value = false
  emit('clear')
}

// Close dropdown when clicking outside
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e: MouseEvent) => {
    const target = e.target as HTMLElement
    if (!target.closest('.search-panel')) {
      showDropdown.value = false
    }
  })
}
</script>

<style scoped>
.search-panel {
  position: relative;
  width: 100%;
}

.search-input-wrap {
  display: flex;
  align-items: center;
  background: #fff;
  border: 1px solid #d0d5dd;
  border-radius: 8px;
  padding: 0 12px;
  gap: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transition: border-color 0.2s, box-shadow 0.2s;
}

.search-input-wrap:focus-within {
  border-color: #1a73e8;
  box-shadow: 0 2px 12px rgba(26, 115, 232, 0.15);
}

.search-icon {
  color: #999;
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  border: none;
  outline: none;
  padding: 10px 0;
  font-size: 14px;
  color: #1a2a4a;
  background: transparent;
}

.search-input::placeholder {
  color: #bbb;
}

.clear-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: #bbb;
  padding: 2px;
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.clear-btn:hover {
  color: #666;
}

.search-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  margin-top: 4px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
  max-height: 360px;
  overflow-y: auto;
  z-index: 1000;
}

.dropdown-status {
  padding: 16px;
  text-align: center;
  font-size: 13px;
  color: #999;
}

.dropdown-error {
  color: #e74c3c;
}

.result-list {
  list-style: none;
  margin: 0;
  padding: 4px;
}

.result-item {
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.1s;
}

.result-item:hover,
.result-item:focus {
  background: #f0f4f8;
}

.result-name {
  font-size: 14px;
  font-weight: 500;
  color: #1a2a4a;
  line-height: 1.4;
}

.result-addr {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
}

.recent-section {
  border-top: 1px solid #f0f4f8;
  padding-top: 4px;
}

.recent-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px 4px;
  font-size: 11px;
  color: #999;
  text-transform: uppercase;
}

.recent-clear-btn {
  background: none;
  border: none;
  color: #1a73e8;
  font-size: 11px;
  cursor: pointer;
}

.recent-item {
  opacity: 0.8;
}

.selected-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  margin-top: 4px;
  background: #e8f0fe;
  border-radius: 6px;
  font-size: 12px;
}

.selected-name {
  color: #1a73e8;
  font-weight: 500;
}

.selected-clear {
  background: none;
  border: none;
  color: #1a73e8;
  cursor: pointer;
  font-size: 14px;
}
</style>
