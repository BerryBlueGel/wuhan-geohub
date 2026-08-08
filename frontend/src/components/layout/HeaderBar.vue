<template>
  <header class="header-bar">
    <div class="header-left">
      <router-link to="/" class="logo">
        <img
          class="logo-icon"
          src="/branding/berrybluegel.png"
          alt="蓝莓味凝胶头像"
        />
        <span class="logo-text">江城资源地图 · Wuhan GeoHub</span>
      </router-link>
    </div>

    <nav class="header-nav">
      <router-link to="/" class="nav-link" active-class="nav-link-active">
        <span>地图</span>
      </router-link>
      <router-link to="/dashboard" class="nav-link" active-class="nav-link-active">
        <span>数据看板</span>
      </router-link>
      <router-link to="/about" class="nav-link" active-class="nav-link-active">
        <span>关于</span>
      </router-link>
    </nav>

    <div class="header-right">
      <a href="https://github.com" target="_blank" rel="noopener" class="github-link" title="GitHub">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
        </svg>
      </a>
    </div>
  </header>
</template>

<script setup lang="ts">
</script>

<style scoped>
.header-bar {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  height: 56px;
  padding: 0 16px;
  background: var(--color-navy, #0a1628);
  color: #fff;
  z-index: 1000;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  justify-self: start;
  min-width: 0;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  color: #fff;
}

.logo-icon {
  width: 30px;
  height: 30px;
  object-fit: cover;
  border: 2px solid rgba(255, 255, 255, 0.82);
  border-radius: 50%;
  background: #9bc8ff;
  box-shadow: 0 0 0 1px rgba(78, 144, 217, 0.35);
}

.logo-text {
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}

.header-nav {
  display: flex;
  gap: 4px;
  justify-self: center;
}

.nav-link {
  padding: 6px 14px;
  border-radius: 6px;
  color: rgba(255, 255, 255, 0.75);
  text-decoration: none;
  font-size: 14px;
  transition: all 0.2s;
}

.nav-link:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.1);
}

.nav-link-active {
  color: #fff;
  background: rgba(255, 255, 255, 0.15);
}

.header-right {
  display: flex;
  align-items: center;
  justify-self: end;
}

.github-link {
  color: rgba(255, 255, 255, 0.7);
  padding: 4px;
  border-radius: 4px;
  transition: color 0.2s;
}

.github-link:hover {
  color: #fff;
}

@media (max-width: 768px) {
  .header-bar {
    padding: 0 10px;
  }
  .logo-text {
    display: none;
  }
  .nav-link {
    padding: 4px 8px;
    font-size: 13px;
  }
}
</style>
