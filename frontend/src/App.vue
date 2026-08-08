<template>
  <div id="app-shell" class="app-shell">
    <router-view />
  </div>
</template>

<script setup lang="ts">
// App shell — views are rendered via <router-view>
</script>

<style scoped>
.app-shell {
  width: 100vw;
  min-height: 100vh;
}
</style>
