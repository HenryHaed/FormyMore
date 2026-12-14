<script setup lang="ts">
import { ref, watch } from "vue";

type LibreroItem = {
  tipo: string;
  id: number;
  titulo: string;
  resumen: string;
  fecha: string;
  autorId: number | null;
};

const props = defineProps<{
  open: boolean;
  apiUrl: string;
  getToken: () => string | null;
}>();
const emit = defineEmits<{ close: []; unauthorized: [] }>();

const items = ref<LibreroItem[]>([]);
const tipo = ref("todos");
const page = ref(1);
const total = ref(0);
const errorMessage = ref("");
const selected = ref<LibreroItem | null>(null);

const filtros = [
  { id: "todos", label: "Todos" },
  { id: "carta", label: "Cartas" },
  { id: "pelicula", label: "Películas" },
  { id: "playlist", label: "Música" },
  { id: "cita", label: "Citas" },
  { id: "album", label: "Álbumes" },
];

function authHeaders() {
  const token = props.getToken();
  if (!token) {
    emit("unauthorized");
    return null;
  }
  return { Authorization: `Bearer ${token}` };
}

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("es", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

async function load() {
  const headers = authHeaders();
  if (!headers) return;
  const res = await fetch(
    `${props.apiUrl}/api/librero?tipo=${encodeURIComponent(tipo.value)}&page=${page.value}&limit=20`,
    { headers }
  );
  if (res.status === 401) return emit("unauthorized");
  const data = await res.json();
  if (!res.ok) {
    errorMessage.value = data.message || "No se pudo cargar el historial.";
    return;
  }
  items.value = data.items || [];
  total.value = data.total || 0;
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      page.value = 1;
      errorMessage.value = "";
      void load();
    } else {
      selected.value = null;
    }
  }
);

watch([tipo, page], () => {
  if (props.open) void load();
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-background/85 p-margin-mobile"
      @click.self="emit('close')"
    >
      <div class="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden border-4 border-on-surface bg-surface pixel-shadow">
        <div class="flex items-center justify-between border-b-4 border-on-surface bg-primary p-unit-4">
          <div>
            <h2 class="font-headline-md uppercase text-on-primary">Librero</h2>
            <p class="font-label-sm uppercase text-on-primary/80">Archivo histórico de la pareja</p>
          </div>
          <button type="button" class="material-symbols-outlined text-on-primary" @click="emit('close')">close</button>
        </div>
        <div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-unit-4 md:p-unit-8">
          <p v-if="errorMessage" class="border-2 border-tertiary px-3 py-2 font-label-sm uppercase text-tertiary">{{ errorMessage }}</p>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="f in filtros"
              :key="f.id"
              type="button"
              class="border-2 px-3 py-1 font-label-sm uppercase"
              :class="tipo === f.id ? 'border-primary bg-primary text-on-primary' : 'border-on-surface'"
              @click="tipo = f.id; page = 1"
            >
              {{ f.label }}
            </button>
          </div>
          <ul class="space-y-2">
            <li v-if="!items.length" class="text-on-surface-variant">Sin registros todavía.</li>
            <li v-for="item in items" :key="`${item.tipo}-${item.id}`">
              <button
                type="button"
                class="w-full border-2 border-on-surface bg-surface-container p-3 text-left"
                @click="selected = item"
              >
                <div class="flex justify-between gap-2 font-label-sm uppercase">
                  <span class="text-secondary">{{ item.tipo }}</span>
                  <span class="text-outline">{{ formatDate(item.fecha) }}</span>
                </div>
                <p class="mt-1 font-label-md uppercase text-primary">{{ item.titulo }}</p>
                <p class="text-sm text-on-surface-variant">{{ item.resumen }}</p>
              </button>
            </li>
          </ul>
          <div class="flex items-center justify-between">
            <button type="button" class="font-label-sm uppercase" :disabled="page <= 1" @click="page -= 1">← Anterior</button>
            <span class="font-label-sm uppercase text-outline">Pág. {{ page }} · {{ total }} ítems</span>
            <button type="button" class="font-label-sm uppercase" :disabled="page * 20 >= total" @click="page += 1">Siguiente →</button>
          </div>
        </div>
      </div>

      <div v-if="selected" class="fixed inset-0 z-[70] flex items-center justify-center bg-background/80 p-4" @click.self="selected = null">
        <div class="w-full max-w-md border-4 border-primary bg-surface p-6 pixel-shadow">
          <p class="font-label-sm uppercase text-secondary">{{ selected.tipo }}</p>
          <h3 class="mt-2 font-headline-md uppercase text-primary">{{ selected.titulo }}</h3>
          <p class="mt-3 whitespace-pre-wrap text-on-surface">{{ selected.resumen }}</p>
          <p class="mt-2 font-label-sm text-outline">{{ formatDate(selected.fecha) }}</p>
          <button type="button" class="mt-4 bg-primary px-4 py-2 font-label-md uppercase text-on-primary" @click="selected = null">Cerrar</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
