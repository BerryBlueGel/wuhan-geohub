<template>
  <div class="draw-toolbar">
    <div class="tool-buttons">
      <button
        class="tool-btn"
        :class="{ active: bufferActive }"
        @click="$emit('start-buffer')"
        title="缓冲区分析"
      >
        ✏️ 缓冲区
      </button>
      <button
        class="tool-btn"
        :class="{ active: activeTool === 'circle' }"
        @click="$emit('start-draw', 'circle')"
        title="圆形绘制"
      >
        ⭕ 圆形
      </button>
      <button
        class="tool-btn"
        :class="{ active: activeTool === 'rectangle' }"
        @click="$emit('start-draw', 'rectangle')"
        title="矩形绘制"
      >
        ⬜ 矩形
      </button>
      <button
        class="tool-btn"
        :class="{ active: activeTool === 'polygon' }"
        @click="$emit('start-draw', 'polygon')"
        title="多边形绘制"
      >
        🔷 多边形
      </button>
    </div>

    <div v-if="activeTool === 'rectangle'" class="draw-hint">
      按住鼠标拖动，松开完成矩形
    </div>
    <div v-else-if="activeTool === 'polygon'" class="draw-hint">
      单击添加顶点，双击完成多边形
    </div>

    <!-- Buffer mode hint -->
    <div v-if="bufferActive" class="buffer-hint">
      请在地图上点击选择缓冲区中心
    </div>

    <!-- 缓冲区半径选择 -->
    <div v-if="bufferActive" class="radius-presets">
      <button
        v-for="r in radiusPresets"
        :key="r"
        class="preset-btn"
        :class="{ active: currentRadius === r }"
        @click="$emit('set-radius', r)"
      >
        {{ r >= 1000 ? (r / 1000) + 'km' : r + 'm' }}
      </button>
      <div class="custom-radius">
        <input
          type="number"
          :value="currentRadius"
          min="50"
          max="100000"
          step="100"
          class="radius-input"
          @input="(e:any) => $emit('set-radius', Number(e.target.value))"
        />
        <span class="radius-unit">m</span>
      </div>
      <button
        class="preset-btn preset-btn-run"
        :disabled="!bufferCenterSet"
        @click="$emit('run-buffer')"
      >
        执行分析
      </button>
    </div>

    <button
      v-if="activeTool || bufferActive"
      class="tool-btn tool-btn-stop"
      @click="$emit('stop-draw')"
    >
      停止绘制
    </button>
    <button class="tool-btn tool-btn-clear" @click="$emit('clear')">
      🗑️ 清除
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  activeTool: string | null
  radiusPresets: number[]
  currentRadius: number
  bufferActive?: boolean
  bufferCenterSet?: boolean
}>()

defineEmits<{
  'start-buffer': []
  'start-draw': [type: string]
  'stop-draw': []
  clear: []
  'set-radius': [radius: number]
  'run-buffer': []
}>()
</script>

<style scoped>
.draw-toolbar {
  background: #fff;
  border-radius: 6px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.tool-buttons {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.tool-btn {
  padding: 5px 10px;
  border: 1px solid #d0d5dd;
  border-radius: 4px;
  background: #f8f9fa;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.15s;
}

.tool-btn:hover { background: #e9ecef; }

.tool-btn.active {
  background: var(--color-water-blue, #1a73e8);
  color: #fff;
  border-color: var(--color-water-blue, #1a73e8);
}

.buffer-hint {
  background: #e8f0fe;
  color: #1a73e8;
  padding: 6px 8px;
  border-radius: 4px;
  font-size: 11px;
  text-align: center;
}

.draw-hint {
  background: #e8f0fe;
  color: #1a73e8;
  padding: 6px 8px;
  border-radius: 4px;
  font-size: 11px;
  line-height: 1.4;
  text-align: center;
}

.tool-btn-stop { border-color: #e74c3c; color: #e74c3c; }
.tool-btn-clear { border-color: #999; color: #666; }

.radius-presets {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  align-items: center;
}

.preset-btn {
  padding: 3px 8px;
  border: 1px solid #d0d5dd;
  border-radius: 4px;
  background: #f0f4f8;
  font-size: 11px;
  cursor: pointer;
}

.preset-btn.active {
  background: var(--color-water-blue, #1a73e8);
  color: #fff;
}

.preset-btn-run {
  background: #27ae60;
  color: #fff;
  border-color: #27ae60;
}

.preset-btn-run:disabled { opacity: 0.5; cursor: not-allowed; }

.custom-radius {
  display: flex;
  align-items: center;
  gap: 2px;
}

.radius-input {
  width: 60px;
  padding: 3px;
  border: 1px solid #d0d5dd;
  border-radius: 4px;
  font-size: 11px;
}

.radius-unit { font-size: 11px; color: #666; }
</style>
