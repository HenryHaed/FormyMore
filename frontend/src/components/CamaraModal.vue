<script setup lang="ts">
import { computed, ref, watch } from "vue";
import FotoThumb from "./FotoThumb.vue";

type FotoItem = {
  id: number;
  pieDeFoto: string | null;
  usuarioId: number;
  destinatarioId: number;
  categoria: string;
  cobraToken: boolean;
  subidoEn: string;
  desbloqueada: boolean;
  esPropia: boolean;
};

const props = defineProps<{
  open: boolean;
  apiUrl: string;
  getToken: () => string | null;
  onTokensUpdated?: (user: {
    saldoTokens: number;
    superTokens: number;
    nombre: string;
  }) => void;
}>();
const emit = defineEmits<{ close: []; unauthorized: [] }>();

const vista = ref<"enviar" | "recibidas" | "enviadas">("enviar");
const categoriaEnvio = ref<"fotos" | "privadas">("fotos");
const filtroCategoria = ref<"todas" | "fotos" | "privadas">("todas");
const cobraToken = ref(false);
const pieDeFoto = ref("");
const selectedFile = ref<File | null>(null);
const previewUrl = ref("");
const dragOver = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const fotos = ref<FotoItem[]>([]);
const parejaNombre = ref("");
const errorMessage = ref("");
const successMessage = ref("");
const sending = ref(false);
const viewerFoto = ref<FotoItem | null>(null);
const viewerUrl = ref("");
const unlocking = ref(false);

const fotosFiltradas = computed(() => {
  if (filtroCategoria.value === "todas") return fotos.value;
  return fotos.value.filter((f) => f.categoria === filtroCategoria.value);
});

function authHeaders(json = true) {
  const token = props.getToken();
  if (!token) {
    emit("unauthorized");
    return null;
  }
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (json) headers["Content-Type"] = "application/json";
  return headers;
}

function clearSelectedFile() {
  selectedFile.value = null;
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = "";
  if (fileInput.value) fileInput.value.value = "";
}

function setFile(file: File | null) {
  clearSelectedFile();
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    errorMessage.value = "Solo se permiten imágenes.";
    return;
  }
  selectedFile.value = file;
  previewUrl.value = URL.createObjectURL(file);
  errorMessage.value = "";
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  setFile(input.files?.[0] || null);
}

function onDrop(event: DragEvent) {
  dragOver.value = false;
  const file = event.dataTransfer?.files?.[0] || null;
  setFile(file);
}

async function loadPartner() {
  const headers = authHeaders();
  if (!headers) return;
  const res = await fetch(`${props.apiUrl}/api/settings/me`, { headers });
  if (res.status === 401) return emit("unauthorized");
  const data = await res.json();
  if (res.ok) {
    parejaNombre.value = data.pareja?.nombre || "";
  }
}

async function loadFotos() {
  const headers = authHeaders();
  if (!headers) return;
  if (vista.value === "enviar") {
    await loadPartner();
    return;
  }
  const caja = vista.value === "enviadas" ? "enviadas" : "recibidas";
  const res = await fetch(
    `${props.apiUrl}/api/fotos?caja=${caja}&categoria=${filtroCategoria.value}`,
    { headers }
  );
  if (res.status === 401) return emit("unauthorized");
  const data = await res.json();
  if (!res.ok) {
    errorMessage.value = data.message || "No se pudieron cargar las fotos.";
    return;
  }
  parejaNombre.value = data.pareja?.nombre || "";
  fotos.value = data.fotos || [];
}

async function enviarFoto() {
  const headers = authHeaders(false);
  if (!headers || !selectedFile.value) {
    errorMessage.value = "Elige una foto primero.";
    return;
  }
  sending.value = true;
  errorMessage.value = "";
  successMessage.value = "";
  try {
    const body = new FormData();
    body.append("foto", selectedFile.value);
    body.append("categoria", categoriaEnvio.value);
    body.append("cobraToken", cobraToken.value ? "true" : "false");
    if (pieDeFoto.value.trim()) body.append("pieDeFoto", pieDeFoto.value.trim());

    const res = await fetch(`${props.apiUrl}/api/fotos`, {
      method: "POST",
      headers,
      body,
    });
    const data = await res.json();
    if (res.status === 401) return emit("unauthorized");
    if (!res.ok) {
      errorMessage.value = data.message || "No se pudo enviar.";
      return;
    }
    successMessage.value = data.message;
    pieDeFoto.value = "";
    cobraToken.value = false;
    clearSelectedFile();
  } finally {
    sending.value = false;
  }
}

async function loadViewerImage(foto: FotoItem) {
  const headers = authHeaders(false);
  if (!headers) return;
  if (viewerUrl.value) URL.revokeObjectURL(viewerUrl.value);
  viewerUrl.value = "";
  const res = await fetch(
    `${props.apiUrl}/api/fotos/${foto.id}/contenido?full=${foto.desbloqueada ? "1" : "0"}`,
    { headers }
  );
  if (res.status === 401) return emit("unauthorized");
  if (!res.ok) {
    errorMessage.value = "No se pudo cargar la imagen.";
    return;
  }
  viewerUrl.value = URL.createObjectURL(await res.blob());
}

async function openFoto(foto: FotoItem) {
  viewerFoto.value = foto;
  await loadViewerImage(foto);
}

async function unlockFoto() {
  if (!viewerFoto.value) return;
  const headers = authHeaders();
  if (!headers) return;
  unlocking.value = true;
  try {
    const res = await fetch(
      `${props.apiUrl}/api/fotos/${viewerFoto.value.id}/desbloquear`,
      { method: "POST", headers }
    );
    const data = await res.json();
    if (res.status === 401) return emit("unauthorized");
    if (!res.ok) {
      errorMessage.value = data.message || "No se pudo desbloquear.";
      return;
    }
    successMessage.value = data.message;
    if (data.user && props.onTokensUpdated) props.onTokensUpdated(data.user);
    viewerFoto.value = { ...viewerFoto.value, desbloqueada: true };
    fotos.value = fotos.value.map((f) =>
      f.id === viewerFoto.value!.id ? { ...f, desbloqueada: true } : f
    );
    await loadViewerImage(viewerFoto.value);
  } finally {
    unlocking.value = false;
  }
}

function closeViewer() {
  viewerFoto.value = null;
  if (viewerUrl.value) URL.revokeObjectURL(viewerUrl.value);
  viewerUrl.value = "";
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      errorMessage.value = "";
      successMessage.value = "";
      vista.value = "enviar";
      void loadFotos();
    } else {
      closeViewer();
      clearSelectedFile();
    }
  }
);

watch([vista, filtroCategoria], () => {
  if (props.open) void loadFotos();
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-background/90 p-3 md:p-6"
      @click.self="emit('close')"
    >
      <div
        class="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden border-4 border-on-surface bg-surface pixel-shadow"
      >
        <header
          class="flex items-center justify-between border-b-4 border-on-surface bg-primary px-4 py-3"
        >
          <div>
            <h2 class="font-headline-md uppercase text-on-primary">Cámara</h2>
            <p class="font-label-sm uppercase text-on-primary/80">
              Envía fotos a {{ parejaNombre || "tu pareja" }}
            </p>
          </div>
          <button
            type="button"
            class="material-symbols-outlined text-on-primary"
            @click="emit('close')"
          >
            close
          </button>
        </header>

        <nav class="flex flex-wrap gap-2 border-b-2 border-on-surface bg-surface-container p-3">
          <button
            v-for="tab in [
              { id: 'enviar', label: 'Enviar' },
              { id: 'recibidas', label: 'Recibidas' },
              { id: 'enviadas', label: 'Enviadas' },
            ]"
            :key="tab.id"
            type="button"
            class="border-2 px-3 py-2 font-label-md uppercase transition"
            :class="
              vista === tab.id
                ? 'border-primary bg-primary text-on-primary'
                : 'border-on-surface bg-surface text-on-surface hover:bg-surface-variant'
            "
            @click="vista = tab.id as typeof vista"
          >
            {{ tab.label }}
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

          <!-- ENVIAR -->
          <div v-if="vista === 'enviar'" class="space-y-4">
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                class="border-2 px-3 py-2 font-label-sm uppercase"
                :class="
                  categoriaEnvio === 'fotos'
                    ? 'border-secondary bg-secondary text-on-secondary'
                    : 'border-on-surface'
                "
                @click="categoriaEnvio = 'fotos'"
              >
                Fotos
              </button>
              <button
                type="button"
                class="border-2 px-3 py-2 font-label-sm uppercase"
                :class="
                  categoriaEnvio === 'privadas'
                    ? 'border-tertiary bg-tertiary-container text-on-tertiary-container'
                    : 'border-on-surface'
                "
                @click="categoriaEnvio = 'privadas'"
              >
                Fotos privadas
              </button>
            </div>

            <div
              class="flex min-h-48 cursor-pointer flex-col items-center justify-center border-4 border-dashed border-on-surface bg-surface-container-low p-6 transition"
              :class="{ 'border-secondary bg-secondary-container/30': dragOver }"
              @dragover.prevent="dragOver = true"
              @dragleave.prevent="dragOver = false"
              @drop.prevent="onDrop"
              @click="fileInput?.click()"
            >
              <span class="material-symbols-outlined mb-2 text-4xl text-secondary"
                >add_photo_alternate</span
              >
              <p class="font-label-md uppercase text-on-surface">
                Arrastra una foto aquí
              </p>
              <p class="mt-1 font-label-sm text-on-surface-variant">
                o toca para elegir archivo
              </p>
              <input
                ref="fileInput"
                type="file"
                accept="image/*"
                class="hidden"
                @change="onFileChange"
              />
            </div>

            <div v-if="previewUrl" class="relative mx-auto max-w-sm">
              <img
                :src="previewUrl"
                alt="Vista previa"
                class="max-h-64 w-full border-2 border-on-surface object-contain"
              />
              <button
                type="button"
                class="absolute right-2 top-2 bg-tertiary-container px-2 py-1 font-label-sm uppercase text-on-tertiary-container"
                @click="clearSelectedFile"
              >
                Quitar
              </button>
            </div>

            <input
              v-model="pieDeFoto"
              class="w-full retro-input px-3 py-2"
              placeholder="Mensaje o pie de foto (opcional)"
            />

            <label
              class="flex cursor-pointer items-center gap-3 border-2 border-on-surface bg-surface-container p-3"
            >
              <input v-model="cobraToken" type="checkbox" class="h-5 w-5 accent-[#ffb780]" />
              <span class="font-label-md uppercase text-on-surface">
                Cobrar 1 token para verla nítida
              </span>
            </label>
            <p class="font-label-sm text-on-surface-variant">
              Si no marcas la casilla, {{ parejaNombre || "tu pareja" }} la ve gratis.
            </p>

            <button
              type="button"
              class="w-full bg-primary px-4 py-3 font-label-md uppercase text-on-primary pixel-border pixel-shadow disabled:opacity-50"
              :disabled="!selectedFile || sending"
              @click="enviarFoto"
            >
              {{
                sending
                  ? "Enviando…"
                  : `Enviar a ${parejaNombre || "…"}`
              }}
            </button>
          </div>

          <!-- LISTAS -->
          <div v-else class="space-y-4">
            <div class="flex flex-wrap gap-2">
              <button
                v-for="f in [
                  { id: 'todas', label: 'Todas' },
                  { id: 'fotos', label: 'Fotos' },
                  { id: 'privadas', label: 'Privadas' },
                ]"
                :key="f.id"
                type="button"
                class="border-2 px-3 py-1 font-label-sm uppercase"
                :class="
                  filtroCategoria === f.id
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-on-surface'
                "
                @click="filtroCategoria = f.id as typeof filtroCategoria"
              >
                {{ f.label }}
              </button>
            </div>

            <div
              v-if="!fotosFiltradas.length"
              class="border-2 border-on-surface bg-surface-container p-8 text-center font-label-md uppercase text-on-surface-variant"
            >
              No hay fotos aquí todavía.
            </div>

            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              <button
                v-for="foto in fotosFiltradas"
                :key="foto.id"
                type="button"
                class="group relative aspect-square overflow-hidden border-2 border-on-surface bg-surface-container"
                @click="openFoto(foto)"
              >
                <FotoThumb
                  :api-url="apiUrl"
                  :foto-id="foto.id"
                  :desbloqueada="foto.desbloqueada"
                  :get-token="getToken"
                />
                <span
                  class="absolute bottom-1 left-1 right-1 bg-background/85 px-1 py-0.5 font-label-sm uppercase"
                >
                  {{
                    foto.desbloqueada
                      ? foto.cobraToken
                        ? "Nítida"
                        : "Gratis"
                      : "1 token"
                  }}
                  · {{ foto.categoria === "privadas" ? "Privada" : "Foto" }}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        v-if="viewerFoto"
        class="fixed inset-0 z-[70] flex items-center justify-center bg-background/92 p-4"
        @click.self="closeViewer"
      >
        <div class="w-full max-w-lg border-4 border-primary bg-surface p-4 pixel-shadow">
          <img
            v-if="viewerUrl"
            :src="viewerUrl"
            alt="Foto"
            class="mx-auto max-h-[55vh] object-contain"
          />
          <p class="mt-3 font-label-sm uppercase text-on-surface-variant">
            {{ viewerFoto.categoria === "privadas" ? "Privada" : "Foto" }}
            ·
            {{
              viewerFoto.esPropia
                ? "Enviada por ti"
                : `De ${parejaNombre || "pareja"}`
            }}
          </p>
          <p class="mt-1 text-on-surface">
            {{ viewerFoto.pieDeFoto || "Sin mensaje" }}
          </p>
          <div class="mt-4 flex flex-wrap gap-2">
            <button
              v-if="!viewerFoto.desbloqueada && viewerFoto.cobraToken"
              type="button"
              class="bg-secondary px-4 py-2 font-label-md uppercase text-on-secondary disabled:opacity-60"
              :disabled="unlocking"
              @click="unlockFoto"
            >
              Ver nítida (1 token)
            </button>
            <button
              type="button"
              class="bg-primary px-4 py-2 font-label-md uppercase text-on-primary"
              @click="closeViewer"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
