<script setup lang="ts">
import type { DictationState } from '#shared/ipc'

const api = window.electronAPI
const settings = useSavedSettings()
const loading = useSettingsLoading()
const state = ref<DictationState>({ phase: 'idle', lastText: '' })
const result = ref<HTMLElement>()
const toast = useToast()

async function copyResult() {
  try {
    await navigator.clipboard.writeText(state.value.lastText)
    toast.add({ title: 'Transcript copied' })
  }
  catch {
    toast.add({ title: 'Copy failed. Select the text and copy it manually.', color: 'error' })
  }
}

const status = computed(() => {
  if (state.value.phase !== 'idle') {
    return {
      label: state.value.phase === 'recording'
        ? 'Recording'
        : 'Transcribing',
      dot: 'bg-blue-500',
    }
  }
  if (loading.value)
    return
  return settings.value.asr.sk
    ? { label: 'Ready', dot: 'bg-emerald-500' }
    : { label: 'API key required', dot: 'bg-red-500' }
})

const unsubscribe = api.onDictationState((value) => {
  if (value.lastText !== state.value.lastText)
    result.value?.scrollTo(0, 0)
  state.value = value
})
onScopeDispose(unsubscribe)
</script>

<template>
  <div class="relative grid min-h-screen place-items-center py-14">
    <AppTitleBar class="absolute inset-x-0 top-0 z-10" />
    <main class="w-full max-w-3xl min-w-0 px-4 sm:px-6">
      <section class="rounded-2xl border border-default">
        <div class="flex items-center gap-3 border-b border-default px-4 py-3 sm:px-6">
          <h1 class="text-sm font-medium">
            Transcript
          </h1>
          <span class="mr-auto flex items-center gap-1.5 text-xs text-muted" role="status">
            <span v-if="status" class="size-1.5 rounded-full" :class="status.dot" />
            {{ status?.label }}
          </span>
          <UButton color="neutral" variant="ghost" size="sm" :disabled="!state.lastText" @click="copyResult">
            Copy
          </UButton>
        </div>
        <div ref="result" class="h-[clamp(10rem,34vh,24rem)] overflow-y-auto p-4 sm:p-6">
          <p v-if="state.lastText" class="select-text text-lg leading-relaxed whitespace-pre-wrap wrap-anywhere">
            {{ state.lastText }}
          </p>
          <p v-else class="flex h-full items-center justify-center text-sm text-muted">
            Your transcript will appear here.
          </p>
        </div>
      </section>
    </main>
    <footer class="absolute inset-x-0 bottom-0 flex min-h-14 items-center justify-center px-4 py-2 text-xs text-muted">
      <span>Hold <UKbd value="CapsLock" /> to speak. Release to paste.</span>
    </footer>
  </div>
</template>
