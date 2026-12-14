<script setup lang="ts">
import { computed, ref, watch } from "vue";

export type CartaItem = {
  id: number;
  emisorId: number;
  receptorId: number;
  titulo: string;
  contenido: string;
  estado: string;
  leido: boolean;
  creadoEn: string;
};

const props = defineProps<{
  open: boolean;
  apiUrl: string;
  getToken: () => string | null;
}>();

const emit = defineEmits<{
  close: [];
  unauthorized: [];
}>();

const vista = ref<"escribir" | "recibidas" | "enviadas">("escribir");
const isLoading = ref(false);
const isSaving = ref(false);
const errorMessage = ref("");
const successMessage = ref("");
const parejaNombre = ref("");
const propios = ref<CartaItem[]>([]);
const recibidos = ref<CartaItem[]>([]);

const titulo = ref("");
const contenido = ref("");
const selectedCarta = ref<CartaItem | null>(null);
const selectedSide = ref<"propia" | "recibida" | null>(null);

const canCompose = computed(() => contenido.value.trim().length > 0);
const listaActual = computed(() =>
  vista.value === "recibidas" ? recibidos.value : propios.value
);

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

function preview(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 80 ? `${clean.slice(0, 80)}…` : clean;
}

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

async function loadCartas() {
  const headers = authHeaders();
  if (!headers) return;

  isLoading.value = true;
  errorMessage.value = "";

  try {
    const response = await fetch(`${props.apiUrl}/api/cartas`, { headers });
    const data = await response.json();

    if (response.status === 401) {
      emit("unauthorized");
      return;
    }

    if (!response.ok) {
      errorMessage.value = data.message || "No se pudieron cargar las cartas.";
      return;
    }

    parejaNombre.value = data.pareja?.nombre || "tu pareja";
    propios.value = data.propios || [];
    recibidos.value = data.recibidos || [];
  } catch {
    errorMessage.value = "No se pudo conectar con el servidor.";
  } finally {
    isLoading.value = false;
  }
}

async function saveCarta(estado: "borrador" | "enviado") {
  const headers = authHeaders();
  if (!headers || !canCompose.value) return;

  isSaving.value = true;
  errorMessage.value = "";
  successMessage.value = "";

  try {
    const response = await fetch(`${props.apiUrl}/api/cartas`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        titulo: titulo.value.trim() || "Sin título",
        contenido: contenido.value.trim(),
        estado,
      }),
    });
    const data = await response.json();

    if (response.status === 401) {
      emit("unauthorized");
      return;
    }

    if (!response.ok) {
      errorMessage.value = data.message || "No se pudo guardar la carta.";
      return;
    }

    successMessage.value = data.message;
    titulo.value = "";
    contenido.value = "";
    await loadCartas();
    if (estado === "enviado") vista.value = "enviadas";
  } catch {
    errorMessage.value = "No se pudo conectar con el servidor.";
  } finally {
    isSaving.value = false;
  }
}

async function openCarta(carta: CartaItem, side: "propia" | "recibida") {
  const headers = authHeaders();
  if (!headers) return;

  selectedSide.value = side;
  selectedCarta.value = carta;

  try {
    const response = await fetch(`${props.apiUrl}/api/cartas/${carta.id}`, {
      headers,
    });
    const data = await response.json();

    if (response.status === 401) {
      emit("unauthorized");
      return;
    }

    if (!response.ok) {
      errorMessage.value = data.message || "No se pudo abrir la carta.";
      return;
    }

    selectedCarta.value = data.carta;
    if (side === "recibida" && data.carta?.leido) {
      recibidos.value = recibidos.value.map((item) =>
        item.id === data.carta.id ? data.carta : item
      );
    }
  } catch {
    errorMessage.value = "No se pudo conectar con el servidor.";
  }
}

function closeDetail() {
  selectedCarta.value = null;
  selectedSide.value = null;
}

function closeAll() {
  closeDetail();
  emit("close");
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      vista.value = "escribir";
      void loadCartas();
    } else {
      closeDetail();
      errorMessage.value = "";
      successMessage.value = "";
    }
  }
);
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-background/90 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cartas-modal-title"
      @click.self="closeAll"
    >
      <div
        class="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden border-4 border-on-surface bg-surface pixel-shadow"
      >
        <header
          class="flex items-center justify-between border-b-4 border-on-surface bg-secondary px-4 py-3"
        >
          <div>
            <h2
              id="cartas-modal-title"
              class="font-headline-md uppercase text-on-secondary"
            >
              Cartas
            </h2>
            <p class="font-label-sm uppercase text-on-secondary/80">
              Solo entre tú y {{ parejaNombre || "tu pareja" }}
            </p>
          </div>
          <button
            type="button"
            class="material-symbols-outlined text-on-secondary"
            aria-label="Cerrar"
            @click="closeAll"
          >
            close
          </button>
        </header>

        <nav class="flex flex-wrap gap-2 border-b-2 border-on-surface bg-surface-container p-3">
          <button
            v-for="tab in [
              { id: 'escribir', label: 'Escribir' },
              { id: 'recibidas', label: 'Recibidas' },
              { id: 'enviadas', label: 'Enviadas' },
            ]"
            :key="tab.id"
            type="button"
            class="border-2 px-3 py-2 font-label-md uppercase"
            :class="
              vista === tab.id
                ? 'border-secondary bg-secondary text-on-secondary'
                : 'border-on-surface bg-surface'
            "
            @click="vista = tab.id as typeof vista"
          >
            {{ tab.label }}
            <span
              v-if="tab.id === 'recibidas' && recibidos.some((c) => !c.leido)"
              class="ml-1 text-tertiary"
              >•</span
            >
          </button>
        </nav>

        <div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 md:p-6">
          <p
            v-if="errorMessage"
            class="border-2 border-tertiary bg-tertiary-container px-3 py-2 font-label-sm uppercase text-on-tertiary-container"
          >
            {{ errorMessage }}
          </p>
          <p
            v-if="successMessage"
            class="border-2 border-secondary bg-secondary-container px-3 py-2 font-label-sm uppercase text-on-secondary-container"
          >
            {{ successMessage }}
          </p>

          <div v-if="vista === 'escribir'" class="space-y-4">
            <label class="block space-y-2">
              <span class="font-label-md uppercase text-secondary">Asunto</span>
              <input
                v-model="titulo"
                type="text"
                maxlength="255"
                class="w-full retro-input px-3 py-2"
                placeholder="Asunto"
              />
            </label>
            <label class="block space-y-2">
              <span class="font-label-md uppercase text-secondary">Mensaje</span>
              <textarea
                v-model="contenido"
                rows="6"
                class="w-full resize-y retro-input px-3 py-2"
                placeholder="Escribe tu carta…"
              />
            </label>
            <div class="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                class="bg-surface-variant px-4 py-3 font-label-md uppercase text-on-surface pixel-border pixel-shadow disabled:opacity-50"
                :disabled="!canCompose || isSaving"
                @click="saveCarta('borrador')"
              >
                Guardar borrador
              </button>
              <button
                type="button"
                class="bg-primary px-4 py-3 font-label-md uppercase text-on-primary pixel-border pixel-shadow disabled:opacity-50"
                :disabled="!canCompose || isSaving"
                @click="saveCarta('enviado')"
              >
                Enviar a {{ parejaNombre || "…" }}
              </button>
            </div>
          </div>

          <div v-else>
            <p
              v-if="isLoading"
              class="font-label-md uppercase text-on-surface-variant"
            >
              Cargando…
            </p>
            <ul v-else class="space-y-2">
              <li
                v-if="!listaActual.length"
                class="border-2 border-on-surface bg-surface-container p-6 text-center font-label-md uppercase text-on-surface-variant"
              >
                {{
                  vista === "recibidas"
                    ? "Todavía no recibes cartas."
                    : "Aún no has enviado cartas."
                }}
              </li>
              <li v-for="carta in listaActual" :key="carta.id">
                <button
                  type="button"
                  class="w-full border-2 border-on-surface bg-surface-container p-4 text-left transition hover:bg-surface-variant"
                  :class="{
                    'border-secondary':
                      vista === 'recibidas' && !carta.leido,
                  }"
                  @click="
                    openCarta(
                      carta,
                      vista === 'recibidas' ? 'recibida' : 'propia'
                    )
                  "
                >
                  <div
                    class="flex items-start justify-between gap-2 font-label-md uppercase"
                  >
                    <span class="text-primary">{{ carta.titulo }}</span>
                    <span class="shrink-0 text-outline">
                      <template v-if="vista === 'enviadas'">
                        {{
                          carta.estado === "borrador" ? "Borrador" : "Enviada"
                        }}
                      </template>
                      <template v-else>
                        {{ carta.leido ? "Leída" : "Nueva" }}
                      </template>
                    </span>
                  </div>
                  <p class="mt-2 text-on-surface-variant">
                    {{ preview(carta.contenido) }}
                  </p>
                  <p class="mt-2 font-label-sm text-outline">
                    {{ formatDate(carta.creadoEn) }}
                  </p>
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div
        v-if="selectedCarta"
        class="fixed inset-0 z-[70] flex items-center justify-center bg-background/85 p-4"
        role="dialog"
        aria-modal="true"
        @click.self="closeDetail"
      >
        <div class="w-full max-w-lg border-4 border-primary bg-surface pixel-shadow">
          <div
            class="flex items-center justify-between border-b-4 border-on-surface bg-primary px-4 py-3"
          >
            <h3 class="font-headline-md uppercase text-on-primary">
              {{ selectedCarta.titulo }}
            </h3>
            <button
              type="button"
              class="material-symbols-outlined text-on-primary"
              @click="closeDetail"
            >
              close
            </button>
          </div>
          <div class="space-y-3 p-6">
            <p class="font-label-sm uppercase text-on-surface-variant">
              <span v-if="selectedSide === 'propia'">
                {{
                  selectedCarta.estado === "borrador"
                    ? "Borrador"
                    : `Enviada a ${parejaNombre}`
                }}
              </span>
              <span v-else>De {{ parejaNombre }}</span>
              · {{ formatDate(selectedCarta.creadoEn) }}
            </p>
            <div
              class="min-h-32 whitespace-pre-wrap border-2 border-on-surface bg-surface-container p-4"
            >
              {{ selectedCarta.contenido }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
