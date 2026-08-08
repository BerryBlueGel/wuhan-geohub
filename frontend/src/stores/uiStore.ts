import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'

export type PanelType = 'detail' | 'analysis' | 'search' | 'district' | null
export type Breakpoint = 'mobile' | 'tablet' | 'desktop'

/**
 * UI state store.
 * Manages side-panel visibility, responsive breakpoints, and global loading flags.
 */
export const useUiStore = defineStore('ui', () => {
  // ---- Side panel ----
  const sidePanelOpen = ref(false)
  const activePanel = ref<PanelType>(null)

  // ---- Responsive ----
  const windowWidth = ref(window.innerWidth)
  const windowHeight = ref(window.innerHeight)

  const breakpoint = computed<Breakpoint>(() => {
    if (windowWidth.value < 768) return 'mobile'
    if (windowWidth.value < 1024) return 'tablet'
    return 'desktop'
  })

  const isMobile = computed(() => breakpoint.value === 'mobile')
  const isTablet = computed(() => breakpoint.value === 'tablet')
  const isDesktop = computed(() => breakpoint.value === 'desktop')

  // ---- Loading states ----
  const globalLoading = ref(false)
  const loadingTasks = ref<Set<string>>(new Set())

  const isLoading = computed(() => loadingTasks.value.size > 0)

  // ---- Actions ----
  function openPanel(type: PanelType) {
    sidePanelOpen.value = true
    activePanel.value = type
  }

  function closePanel() {
    sidePanelOpen.value = false
    activePanel.value = null
  }

  function togglePanel(type: PanelType) {
    if (sidePanelOpen.value && activePanel.value === type) {
      closePanel()
    } else {
      openPanel(type)
    }
  }

  function setWindowSize(width: number, height: number) {
    windowWidth.value = width
    windowHeight.value = height
  }

  function startLoading(taskId: string) {
    loadingTasks.value.add(taskId)
  }

  function stopLoading(taskId: string) {
    loadingTasks.value.delete(taskId)
  }

  function setGlobalLoading(loading: boolean) {
    globalLoading.value = loading
  }

  function reset() {
    sidePanelOpen.value = false
    activePanel.value = null
    loadingTasks.value.clear()
    globalLoading.value = false
  }

  return {
    // state
    sidePanelOpen,
    activePanel,
    windowWidth,
    windowHeight,
    globalLoading,
    loadingTasks,
    // computed
    breakpoint,
    isMobile,
    isTablet,
    isDesktop,
    isLoading,
    // actions
    openPanel,
    closePanel,
    togglePanel,
    setWindowSize,
    startLoading,
    stopLoading,
    setGlobalLoading,
    reset,
  }
})
