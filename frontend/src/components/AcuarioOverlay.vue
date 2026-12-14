<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";

const props = defineProps<{
  open: boolean;
  videoSrc?: string;
  apiUrl?: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

const videoRef = ref<HTMLVideoElement | null>(null);
const isMobilePortrait = ref(false);
const fetchedSrc = ref("");
let mediaQuery: MediaQueryList | null = null;

const apiBase = computed(() =>
  (props.apiUrl || import.meta.env.VITE_API_URL || "http://localhost:3005").replace(
    /\/$/,
    ""
  )
);

const resolvedSrc = computed(() => {
  if (props.videoSrc) return props.videoSrc;
  if (fetchedSrc.value) return fetchedSrc.value;
  return `${apiBase.value}/uploads/acuario.mp4`;
});

async function loadVideoUrl() {
  try {
    const res = await fetch(`${apiBase.value}/api/acuario`);
    if (!res.ok) return;
    const data = (await res.json()) as { url?: string };
    if (data.url) fetchedSrc.value = data.url;
  } catch {
    // fallback local path
  }
}

function syncViewport() {
  isMobilePortrait.value =
    window.matchMedia("(max-width: 767px)").matches ||
    window.matchMedia("(orientation: portrait) and (max-width: 1024px)").matches;
}

async function startPlayback() {
  await nextTick();
  const video = videoRef.value;
  if (!video || !props.open) return;

  video.currentTime = 0;
  try {
    await video.play();
  } catch {
    // En algunos móviles hace falta muted para iniciar; el gesto de click ya abrió el overlay.
    video.muted = true;
    try {
      await video.play();
    } catch {
      // Si falla igual, el usuario puede usar controles nativos del SO.
    }
  }
}

function stopPlayback() {
  const video = videoRef.value;
  if (!video) return;
  video.pause();
  video.removeAttribute("src");
  video.load();
}

function closeAcuario() {
  stopPlayback();
  emit("close");
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && props.open) {
    closeAcuario();
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    if (isOpen) {
      syncViewport();
      await loadVideoUrl();
      await startPlayback();
    } else {
      stopPlayback();
    }
  }
);

onMounted(() => {
  syncViewport();
  mediaQuery = window.matchMedia("(max-width: 767px)");
  mediaQuery.addEventListener("change", syncViewport);
  window.addEventListener("resize", syncViewport);
  window.addEventListener("orientationchange", syncViewport);
  window.addEventListener("keydown", onKeydown);
});

onUnmounted(() => {
  mediaQuery?.removeEventListener("change", syncViewport);
  window.removeEventListener("resize", syncViewport);
  window.removeEventListener("orientationchange", syncViewport);
  window.removeEventListener("keydown", onKeydown);
  document.body.style.overflow = "";
  stopPlayback();
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="acuario-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Modo acuario"
    >
      <div
        class="acuario-stage"
        :class="{ 'acuario-stage--mobile': isMobilePortrait }"
      >
        <video
          ref="videoRef"
          class="acuario-video"
          :class="{ 'acuario-video--pan': isMobilePortrait }"
          :src="resolvedSrc"
          autoplay
          loop
          playsinline
          preload="auto"
        />
      </div>

      <button
        type="button"
        class="acuario-exit"
        @click="closeAcuario"
      >
        Salir del acuario
      </button>
    </div>
  </Teleport>
</template>

<style scoped>
.acuario-overlay {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: #000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.acuario-stage {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: #000;
}

.acuario-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center center;
  display: block;
  background: #000;
}

/* En móvil vertical: video horizontal a pantalla completa con recorrido lento a la derecha */
.acuario-video--pan {
  object-fit: cover;
  animation: acuario-pan 48s linear infinite alternate;
}

@keyframes acuario-pan {
  0% {
    object-position: 0% center;
  }
  100% {
    object-position: 100% center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .acuario-video--pan {
    animation: none;
    object-position: center center;
  }
}

.acuario-exit {
  position: absolute;
  z-index: 2;
  left: 50%;
  bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%);
  padding: 0.75rem 1.25rem;
  border: 2px solid #e1e1f7;
  background: #bfc3f4;
  color: #282d55;
  font-family: "Space Mono", monospace;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  box-shadow: 4px 4px 0 0 rgba(16, 18, 34, 1);
  cursor: pointer;
}

.acuario-exit:active {
  transform: translate(-50%, 4px);
  box-shadow: none;
}

.acuario-exit:focus-visible {
  outline: 2px solid #ffb2be;
  outline-offset: 3px;
}
</style>
