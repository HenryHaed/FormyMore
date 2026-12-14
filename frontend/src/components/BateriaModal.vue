<script setup lang="ts">
import { ref, watch } from "vue";

type PlaylistItem = {
  id: number;
  titulo: string;
  urlYoutubeMusic: string;
  categoria: string;
  creadorId: number;
  creadoEn: string;
};

const props = defineProps<{
  open: boolean;
  apiUrl: string;
  getToken: () => string | null;
}>();
const emit = defineEmits<{ close: []; unauthorized: [] }>();

const playlists = ref<PlaylistItem[]>([]);
const titulo = ref("");
const url = ref("");
const categoria = ref("Citas");
const errorMessage = ref("");
const successMessage = ref("");

function authHeaders() {
  const token = props.getToken();
  if (!token) {
    emit("unauthorized");
    return null;
  }
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

async function load() {
  const headers = authHeaders();
  if (!headers) return;
  const res = await fetch(`${props.apiUrl}/api/playlists`, { headers });
  if (res.status === 401) return emit("unauthorized");
  const data = await res.json();
  if (!res.ok) {
    errorMessage.value = data.message || "Error al cargar playlists.";
    return;
  }
  playlists.value = data.playlists || [];
}

async function save() {
  const headers = authHeaders();
  if (!headers) return;
  const res = await fetch(`${props.apiUrl}/api/playlists`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      titulo: titulo.value,
      urlYoutubeMusic: url.value,
      categoria: categoria.value,
    }),
  });
  const data = await res.json();
  if (res.status === 401) return emit("unauthorized");
  if (!res.ok) {
    errorMessage.value = data.message || "No se pudo guardar.";
    return;
  }
  successMessage.value = data.message;
  titulo.value = "";
  url.value = "";
  await load();
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      errorMessage.value = "";
      successMessage.value = "";
      void load();
    }
  }
);
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-background/85 p-margin-mobile"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-3xl border-4 border-on-surface bg-surface pixel-shadow">
        <div class="flex items-center justify-between border-b-4 border-on-surface bg-secondary p-unit-4">
          <h2 class="font-headline-md uppercase text-on-secondary">Batería · YouTube Music</h2>
          <button type="button" class="material-symbols-outlined text-on-secondary" @click="emit('close')">close</button>
        </div>
        <div class="max-h-[80vh] space-y-4 overflow-y-auto p-unit-8">
          <p v-if="errorMessage" class="border-2 border-tertiary px-3 py-2 font-label-sm uppercase text-tertiary">{{ errorMessage }}</p>
          <p v-if="successMessage" class="border-2 border-secondary px-3 py-2 font-label-sm uppercase text-secondary">{{ successMessage }}</p>
          <div class="grid gap-3">
            <input v-model="titulo" class="retro-input px-3 py-2" placeholder="Título" />
            <input v-model="url" class="retro-input px-3 py-2" placeholder="Link de YouTube Music" />
            <input v-model="categoria" class="retro-input px-3 py-2" placeholder="Categoría" />
            <button type="button" class="bg-primary px-4 py-3 font-label-md uppercase text-on-primary pixel-border pixel-shadow" @click="save">
              Recomendar playlist
            </button>
          </div>
          <ul class="space-y-2">
            <li v-for="item in playlists" :key="item.id" class="flex items-center justify-between gap-3 border-2 border-on-surface bg-surface-container p-3">
              <div>
                <p class="font-label-md uppercase text-primary">{{ item.titulo }}</p>
                <p class="font-label-sm uppercase text-on-surface-variant">{{ item.categoria }}</p>
              </div>
              <a :href="item.urlYoutubeMusic" target="_blank" rel="noopener noreferrer" class="bg-secondary px-3 py-2 font-label-sm uppercase text-on-secondary">
                Abrir
              </a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </Teleport>
</template>
