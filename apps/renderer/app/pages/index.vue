<script setup lang="ts">
import type { DictationState } from '#shared/ipc'

const { displayName } = useAppConfig()
const api = window.electronAPI
const settings = useSavedSettings()
const loading = useSettingsLoading()
const state = ref<DictationState>({ phase: 'idle', lastText: '' })
const result = ref<HTMLElement>()
const toast = useToast()

async function copyResult() {
  try {
    await navigator.clipboard.writeText(state.value.lastText)
    toast.add({ title: '已复制识别结果' })
  }
  catch {
    toast.add({ title: '复制失败，请选中文字手动复制', color: 'error' })
  }
}

const status = computed(() => {
  if (state.value.phase !== 'idle') {
    return {
      label: state.value.phase === 'recording'
        ? '录音中'
        : '识别中',
      dot: 'bg-blue-500',
    }
  }
  if (loading.value)
    return
  return settings.value.asr.sk
    ? { label: '已就绪', dot: 'bg-emerald-500' }
    : { label: '请先设置识别密钥', dot: 'bg-red-500' }
})

const unsubscribe = api.onDictationState((value) => {
  if (value.lastText !== state.value.lastText)
    result.value?.scrollTo(0, 0)
  state.value = value
})
onScopeDispose(unsubscribe)
</script>

<template>
  <div class="grid min-h-screen grid-rows-[auto_1fr_auto]">
    <header class="flex items-center gap-2 px-5 py-3 [app-region:drag]">
      <span class="mr-auto font-semibold tracking-wide">{{ displayName }}</span>
      <button aria-label="隐藏到托盘" class="size-8 rounded-md hover:bg-elevated [app-region:no-drag]" @click="api.hideWindow()">
        <svg viewBox="0 0 16 16" class="mx-auto size-4" stroke="currentColor"><path d="M3 3L13 13M13 3L3 13" /></svg>
      </button>
    </header>
    <main class="w-full max-w-3xl min-w-0 place-self-center px-4 pb-8 sm:px-6">
      <section class="rounded-2xl border border-default">
        <div class="flex items-center gap-3 border-b border-default px-4 py-3 sm:px-6">
          <h1 class="text-sm font-medium">
            识别结果
          </h1>
          <span class="mr-auto flex items-center gap-1.5 text-xs text-muted" role="status">
            <span v-if="status" class="size-1.5 rounded-full" :class="status.dot" />
            {{ status?.label }}
          </span>
          <UButton color="neutral" variant="ghost" size="sm" :disabled="!state.lastText" @click="copyResult">
            复制
          </UButton>
        </div>
        <div ref="result" class="h-[clamp(10rem,34vh,24rem)] overflow-y-auto p-4 sm:p-6">
          <p v-if="state.lastText" class="select-text text-lg leading-relaxed whitespace-pre-wrap wrap-anywhere">
            {{ state.lastText }}
          </p>
          <p v-else class="flex h-full items-center justify-center text-sm text-muted">
            识别结果将显示在这里
          </p>
        </div>
      </section>
    </main>
    <footer class="flex min-h-14 flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 py-2 text-xs text-muted">
      <span>按住 <UKbd value="CapsLock" /> 说话，松开自动粘贴</span>
      <span>连按两次 <UKbd value="shift" /> 打开命令面板</span>
    </footer>
  </div>
</template>
