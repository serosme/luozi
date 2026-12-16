<script setup lang="ts">
import { zh_cn } from '@nuxt/ui/locale'

const settings = useSettings()
</script>

<template>
  <UApp :locale="zh_cn">
    <NuxtPage />
    <SettingsModal :settings="settings" />
    <AppCommandPalette />
  </UApp>
</template>
