<script setup lang="ts">
import { ref, watch } from "vue";

type MovieResult = {
  tmdbId: number;
  titulo: string;
  sinopsis: string;
  urlPoster: string | null;
  anio: number | null;
};

type Recomendacion = MovieResult & {
  id: number;
  estado: string;
  recomendadoPorId: number;
  creadoEn: string;
};

const props = defineProps<{
  open: boolean;
  apiUrl: string;
  getToken: () => string | null;
}>();

const emit = defineEmits<{ close: []; unauthorized: [] }>();

const query = ref("");
const results = ref<MovieResult[]>([]);
const recomendaciones = ref<Recomendacion[]>([]);
const loading = ref(false);
const errorMessage = ref("");
const successMessage = ref("");
const selected = ref<Recomendacion | MovieResult | null>(null);
const parejaNombre = ref("");

function authHeaders() {
  const token = props.getToken();
  if (!token) {
    emit("unauthorized");
    return null;
  }
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

async function loadRecomendaciones() {
  const headers = authHeaders();
  if (!headers) return;
  const [recsRes, meRes] = await Promise.all([
    fetch(`${props.apiUrl}/api/peliculas/recomendaciones`, { headers }),
    fetch(`${props.apiUrl}/api/settings/me`, { headers }),
  ]);
  if (recsRes.status === 401 || meRes.status === 401) return emit("unauthorized");
  const data = await recsRes.json();
  const me = await meRes.json();
  if (!recsRes.ok) {
    errorMessage.value = data.message || "No se pudieron cargar recomendaciones.";
    return;
  }
  recomendaciones.value = data.recomendaciones || [];
  if (meRes.ok) parejaNombre.value = me.pareja?.nombre || "";
}

async function buscar() {
  const headers = authHeaders();
  if (!headers) return;
  loading.value = true;
  errorMessage.value = "";
  try {
    const res = await fetch(
      `${props.apiUrl}/api/peliculas/buscar?q=${encodeURIComponent(query.value.trim())}`,
      { headers }
    );
    const data = await res.json();
    if (res.status === 401) return emit("unauthorized");
    if (!res.ok) {
      errorMessage.value = data.message || "Búsqueda fallida.";
      return;
    }
    results.value = data.results || [];
  } catch {
    errorMessage.value = "No se pudo conectar con el servidor.";
  } finally {
    loading.value = false;
  }
}

async function recomendar(movie: MovieResult) {
  const headers = authHeaders();
  if (!headers) return;
  const res = await fetch(`${props.apiUrl}/api/peliculas/recomendaciones`, {
    method: "POST",
    headers,
    body: JSON.stringify(movie),
  });
  const data = await res.json();
  if (res.status === 401) return emit("unauthorized");
  if (!res.ok) {
    errorMessage.value = data.message || "No se pudo recomendar.";
    return;
  }
  successMessage.value = data.message;
  results.value = [];
  query.value = "";
  await loadRecomendaciones();
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      errorMessage.value = "";
      successMessage.value = "";
      void loadRecomendaciones();
    } else {
      selected.value = null;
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
      <div class="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden border-4 border-on-surface bg-surface pixel-shadow">
        <div class="flex items-center justify-between border-b-4 border-on-surface bg-primary p-unit-4">
          <h2 class="font-headline-md text-headline-md uppercase text-on-primary">Televisor · Películas</h2>
          <button type="button" class="material-symbols-outlined text-on-primary" @click="emit('close')">close</button>
        </div>
        <div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-unit-4 md:p-unit-8">
          <p v-if="errorMessage" class="border-2 border-tertiary bg-tertiary-container px-3 py-2 font-label-sm uppercase text-on-tertiary-container">{{ errorMessage }}</p>
          <p v-if="successMessage" class="border-2 border-secondary bg-secondary-container px-3 py-2 font-label-sm uppercase text-on-secondary-container">{{ successMessage }}</p>

          <div class="flex flex-col gap-2 sm:flex-row">
            <input v-model="query" class="w-full retro-input px-3 py-2" placeholder="Buscar película en TMDB…" @keyup.enter="buscar" />
            <button type="button" class="bg-primary px-4 py-2 font-label-md uppercase text-on-primary pixel-border pixel-shadow" :disabled="loading" @click="buscar">Buscar</button>
          </div>

          <div class="grid gap-4 md:grid-cols-2">
            <section class="border-4 border-on-surface bg-surface-container-low">
              <header class="border-b-4 border-on-surface bg-secondary p-2">
                <h3 class="font-headline-md uppercase text-on-secondary">Panel de control</h3>
              </header>
              <ul class="max-h-80 space-y-2 overflow-y-auto p-3">
                <li v-if="!results.length" class="text-on-surface-variant">Busca un título para recomendar.</li>
                <li v-for="movie in results" :key="movie.tmdbId" class="flex gap-3 border-2 border-on-surface bg-surface p-2">
                  <img v-if="movie.urlPoster" :src="movie.urlPoster" alt="" class="h-24 w-16 object-cover" />
                  <div class="min-w-0 flex-1">
                    <p class="font-label-md uppercase text-primary">{{ movie.titulo }} <span v-if="movie.anio">({{ movie.anio }})</span></p>
                    <p class="line-clamp-3 text-sm text-on-surface-variant">{{ movie.sinopsis }}</p>
                    <button type="button" class="mt-2 bg-primary px-3 py-1 font-label-sm uppercase text-on-primary" @click="recomendar(movie)">Recomendar a {{ parejaNombre || "…" }}</button>
                  </div>
                </li>
              </ul>
            </section>

            <section class="border-4 border-on-surface bg-surface-container-low">
              <header class="border-b-4 border-on-surface bg-tertiary-container p-2">
                <h3 class="font-headline-md uppercase text-on-tertiary-container">Para ver en pareja</h3>
              </header>
              <ul class="max-h-80 space-y-2 overflow-y-auto p-3">
                <li v-if="!recomendaciones.length" class="text-on-surface-variant">Aún no hay recomendaciones.</li>
                <li v-for="item in recomendaciones" :key="item.id">
                  <button type="button" class="flex w-full gap-3 border-2 border-on-surface bg-surface p-2 text-left" @click="selected = item">
                    <img v-if="item.urlPoster" :src="item.urlPoster" alt="" class="h-24 w-16 object-cover" />
                    <div>
                      <p class="font-label-md uppercase text-primary">{{ item.titulo }}</p>
                      <p class="line-clamp-2 text-sm text-on-surface-variant">{{ item.sinopsis }}</p>
                    </div>
                  </button>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>

      <div v-if="selected" class="fixed inset-0 z-[70] flex items-center justify-center bg-background/80 p-4" @click.self="selected = null">
        <div class="max-h-[90vh] w-full max-w-lg overflow-y-auto border-4 border-primary bg-surface pixel-shadow p-6">
          <img v-if="selected.urlPoster" :src="selected.urlPoster" alt="" class="mx-auto mb-4 max-h-80 object-contain" />
          <h3 class="font-headline-md uppercase text-primary">{{ selected.titulo }}</h3>
          <p class="mt-3 whitespace-pre-wrap text-on-surface">{{ selected.sinopsis || "Sin sinopsis." }}</p>
          <button type="button" class="mt-4 bg-primary px-4 py-2 font-label-md uppercase text-on-primary" @click="selected = null">Cerrar</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
