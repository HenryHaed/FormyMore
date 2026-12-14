<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";

const props = defineProps<{
  apiUrl: string;
  fotoId: number;
  desbloqueada: boolean;
  getToken: () => string | null;
}>();

const src = ref("");

async function load() {
  const token = props.getToken();
  if (!token) return;
  if (src.value) URL.revokeObjectURL(src.value);
  src.value = "";
  const res = await fetch(
    `${props.apiUrl}/api/fotos/${props.fotoId}/contenido?full=${props.desbloqueada ? "1" : "0"}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) return;
  src.value = URL.createObjectURL(await res.blob());
}

onMounted(() => {
  void load();
});

watch(
  () => [props.fotoId, props.desbloqueada] as const,
  () => {
    void load();
  }
);

onUnmounted(() => {
  if (src.value) URL.revokeObjectURL(src.value);
});
</script>

<template>
  <img
    v-if="src"
    :src="src"
    alt=""
    class="h-full w-full object-cover"
    :class="{ 'scale-110 blur-md': !desbloqueada }"
  />
  <div
    v-else
    class="flex h-full w-full items-center justify-center bg-surface-container-lowest font-label-sm uppercase text-outline"
  >
    …
  </div>
</template>
