<script setup lang="ts">
import { computed, ref, watch } from "vue";

type Tema = {
  id: number;
  titulo: string;
  detalle: string | null;
  estado: string;
  creadorId: number;
  creadoEn: string;
};

const props = defineProps<{
  open: boolean;
  apiUrl: string;
  getToken: () => string | null;
}>();
const emit = defineEmits<{ close: []; unauthorized: [] }>();

const temas = ref<Tema[]>([]);
const titulo = ref("");
const detalle = ref("");
const errorMessage = ref("");
const successMessage = ref("");
const loading = ref(false);

const pendientes = computed(() =>
  temas.value.filter((t) => t.estado === "pendiente")
);
const hablados = computed(() => temas.value.filter((t) => t.estado === "hablado"));

function authHeaders() {
  const token = props.getToken();
  if (!token) {
    emit("unauthorized");
    return null;
  }
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

async function load() {
  const headers = authHeaders();
  if (!headers) return;
  loading.value = true;
  try {
    const res = await fetch(`${props.apiUrl}/api/tablero`, { headers });
    if (res.status === 401) return emit("unauthorized");
    const data = await res.json();
    if (!res.ok) {
      errorMessage.value = data.message || "No se pudo cargar el tablero.";
      return;
    }
    temas.value = data.temas || [];
  } finally {
    loading.value = false;
  }
}

async function addTema() {
  const headers = authHeaders();
  if (!headers || !titulo.value.trim()) return;
  errorMessage.value = "";
  successMessage.value = "";
  const res = await fetch(`${props.apiUrl}/api/tablero`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      titulo: titulo.value.trim(),
      detalle: detalle.value.trim() || undefined,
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
  detalle.value = "";
  await load();
}

async function markHablado(tema: Tema) {
  const headers = authHeaders();
  if (!headers) return;
  const res = await fetch(`${props.apiUrl}/api/tablero/${tema.id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ estado: "hablado" }),
  });
  if (res.status === 401) return emit("unauthorized");
  await load();
}

async function removeTema(tema: Tema) {
  const headers = authHeaders();
  if (!headers) return;
  const res = await fetch(`${props.apiUrl}/api/tablero/${tema.id}`, {
    method: "DELETE",
    headers,
  });
  if (res.status === 401) return emit("unauthorized");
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
      class="fixed inset-0 z-[60] flex items-center justify-center bg-background/90 p-3 md:p-6"
      @click.self="emit('close')"
    >
      <div
        class="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden border-4 border-on-surface bg-surface pixel-shadow"
      >
        <header
          class="flex items-center justify-between border-b-4 border-on-surface bg-secondary px-4 py-3"
        >
          <div>
            <h2 class="font-headline-md uppercase text-on-secondary">
              Tablero
            </h2>
            <p class="font-label-sm uppercase text-on-secondary/80">
              Temas pendientes para conversar
            </p>
          </div>
          <button
            type="button"
            class="material-symbols-outlined text-on-secondary"
            @click="emit('close')"
          >
            close
          </button>
        </header>

        <div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 md:p-6">
          <p
            v-if="errorMessage"
            class="border-2 border-tertiary px-3 py-2 font-label-sm uppercase text-tertiary"
          >
            {{ errorMessage }}
          </p>
          <p
            v-if="successMessage"
            class="border-2 border-secondary px-3 py-2 font-label-sm uppercase text-secondary"
          >
            {{ successMessage }}
          </p>

          <div class="grid gap-3 border-2 border-on-surface bg-surface-container p-4">
            <input
              v-model="titulo"
              class="retro-input px-3 py-2"
              placeholder="Tema a hablar"
            />
            <textarea
              v-model="detalle"
              rows="2"
              class="retro-input px-3 py-2"
              placeholder="Notas (opcional)"
            />
            <button
              type="button"
              class="bg-primary px-4 py-3 font-label-md uppercase text-on-primary pixel-border pixel-shadow"
              @click="addTema"
            >
              Fijar en el tablero
            </button>
          </div>

          <section>
            <h3 class="mb-2 font-headline-md uppercase text-primary">
              Pendientes
            </h3>
            <p
              v-if="loading"
              class="font-label-sm uppercase text-on-surface-variant"
            >
              Cargando…
            </p>
            <ul class="space-y-2">
              <li
                v-if="!pendientes.length"
                class="border-2 border-on-surface bg-surface-container p-4 text-center font-label-sm uppercase text-on-surface-variant"
              >
                No hay temas pendientes.
              </li>
              <li
                v-for="tema in pendientes"
                :key="tema.id"
                class="border-2 border-on-surface bg-surface-container p-4"
              >
                <p class="font-label-md uppercase text-primary">
                  {{ tema.titulo }}
                </p>
                <p v-if="tema.detalle" class="mt-1 text-on-surface-variant">
                  {{ tema.detalle }}
                </p>
                <div class="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="bg-secondary px-3 py-2 font-label-sm uppercase text-on-secondary"
                    @click="markHablado(tema)"
                  >
                    Ya lo hablamos
                  </button>
                  <button
                    type="button"
                    class="border-2 border-on-surface px-3 py-2 font-label-sm uppercase"
                    @click="removeTema(tema)"
                  >
                    Quitar
                  </button>
                </div>
              </li>
            </ul>
          </section>

          <section v-if="hablados.length">
            <h3 class="mb-2 font-headline-md uppercase text-outline">
              Ya hablados
            </h3>
            <ul class="space-y-2 opacity-70">
              <li
                v-for="tema in hablados"
                :key="tema.id"
                class="border-2 border-on-surface p-3"
              >
                <p class="font-label-md uppercase line-through">
                  {{ tema.titulo }}
                </p>
                <button
                  type="button"
                  class="mt-2 font-label-sm uppercase text-outline underline"
                  @click="removeTema(tema)"
                >
                  Eliminar
                </button>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  </Teleport>
</template>
