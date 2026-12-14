<script setup lang="ts">
import { ref, watch } from "vue";

type Cita = {
  id: number;
  titulo: string;
  descripcion: string | null;
  urlRedSocial: string | null;
  estado: string;
  proponenteId: number;
  creadoEn: string;
};

const props = defineProps<{
  open: boolean;
  apiUrl: string;
  getToken: () => string | null;
}>();
const emit = defineEmits<{ close: []; unauthorized: [] }>();

const citas = ref<Cita[]>([]);
const titulo = ref("");
const descripcion = ref("");
const urlRedSocial = ref("");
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
  const res = await fetch(`${props.apiUrl}/api/citas?recent=1`, { headers });
  if (res.status === 401) return emit("unauthorized");
  const data = await res.json();
  if (!res.ok) {
    errorMessage.value = data.message || "Error al cargar citas.";
    return;
  }
  citas.value = data.citas || [];
}

async function save() {
  const headers = authHeaders();
  if (!headers) return;
  const res = await fetch(`${props.apiUrl}/api/citas`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      titulo: titulo.value,
      descripcion: descripcion.value,
      urlRedSocial: urlRedSocial.value || undefined,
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
  descripcion.value = "";
  urlRedSocial.value = "";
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
          <h2 class="font-headline-md uppercase text-on-secondary">Pizza · Cenas y lugares</h2>
          <button type="button" class="material-symbols-outlined text-on-secondary" @click="emit('close')">close</button>
        </div>
        <div class="max-h-[80vh] space-y-4 overflow-y-auto p-unit-8">
          <p v-if="errorMessage" class="border-2 border-tertiary px-3 py-2 font-label-sm uppercase text-tertiary">{{ errorMessage }}</p>
          <p v-if="successMessage" class="border-2 border-secondary px-3 py-2 font-label-sm uppercase text-secondary">{{ successMessage }}</p>
          <div class="grid gap-3">
            <input v-model="titulo" class="retro-input px-3 py-2" placeholder="Lugar" />
            <textarea v-model="descripcion" rows="3" class="retro-input px-3 py-2" placeholder="Idea de la cita" />
            <input v-model="urlRedSocial" class="retro-input px-3 py-2" placeholder="Link opcional" />
            <button type="button" class="bg-primary px-4 py-3 font-label-md uppercase text-on-primary pixel-border pixel-shadow" @click="save">
              Proponer cita
            </button>
          </div>
          <ul class="space-y-2">
            <li v-for="cita in citas" :key="cita.id" class="border-2 border-on-surface bg-surface-container p-3">
              <p class="font-label-md uppercase text-primary">{{ cita.titulo }}</p>
              <p class="mt-1 text-on-surface-variant">{{ cita.descripcion }}</p>
              <a
                v-if="cita.urlRedSocial"
                :href="cita.urlRedSocial"
                target="_blank"
                rel="noopener noreferrer"
                class="mt-2 inline-block font-label-sm uppercase text-secondary underline"
              >
                Ver en red social
              </a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </Teleport>
</template>
