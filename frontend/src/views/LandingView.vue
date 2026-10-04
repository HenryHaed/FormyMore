<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import bedroomImg from "../assets/bedroomvin.png";

const router = useRouter();
const activeHotspotId = ref<string | null>(null);
const isTokenModalOpen = ref(false);
const tokenMessage = ref("");
const tokenError = ref("");
const isTokenActionLoading = ref(false);
const authVersion = ref(0);
const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3001";

const navItems = [
  { label: "Inventario", routeName: "inventario" },
  { label: "Pareja", routeName: "pareja" },
  { label: "Ajustes", routeName: "ajustes" },
] as const;

const hotspots = [
  {
    id: "puerta",
    name: "Puerta",
    style: { left: "8.6%", top: "20.8%", width: "8.9%", height: "35.1%" },
  },
  {
    id: "archivadores",
    name: "Archivadores",
    style: { left: "24.3%", top: "20.9%", width: "10.8%", height: "7.9%" },
  },
  {
    id: "cartas",
    name: "Cartas",
    style: { left: "7.6%", top: "60.8%", width: "14.4%", height: "11.1%" },
  },
  {
    id: "pizza",
    name: "Pizza",
    style: { left: "33.6%", top: "57.5%", width: "11.5%", height: "16.6%" },
  },
  {
    id: "control",
    name: "Control",
    style: { left: "46.1%", top: "69.1%", width: "9.7%", height: "10.2%" },
  },
  {
    id: "acuario",
    name: "Acuario",
    style: { left: "62.1%", top: "23.8%", width: "7.1%", height: "15.4%" },
  },
  {
    id: "camara",
    name: "Cámara",
    style: { left: "69.1%", top: "34.4%", width: "4.5%", height: "12.3%" },
  },
  {
    id: "tablero",
    name: "Tablero de corcho",
    style: { left: "79.7%", top: "14.2%", width: "16.6%", height: "20.6%" },
  },
  {
    id: "instrumentos",
    name: "Instrumentos",
    style: { left: "75.5%", top: "34.8%", width: "18.6%", height: "44.1%" },
  },
] as const;

const activeHotspot = computed(
  () => hotspots.find((hotspot) => hotspot.id === activeHotspotId.value) ?? null
);
const isAuthenticated = computed(() => {
  authVersion.value;
  return Boolean(localStorage.getItem("fm_token"));
});
const playerName = computed(() => {
  authVersion.value;
  return localStorage.getItem("fm_user") || "Jugador";
});
const tokenBalance = computed(() => {
  authVersion.value;
  return Number(localStorage.getItem("fm_tokens") || 0);
});
const superTokenBalance = computed(() => {
  authVersion.value;
  return Number(localStorage.getItem("fm_super_tokens") || 0);
});
const recipientName = computed(() =>
  playerName.value.toLowerCase() === "andrea" ? "Henry" : "Andrea"
);

onMounted(() => {
  void refreshSession();
});

function getToken() {
  return localStorage.getItem("fm_token");
}

function saveSessionUser(user: {
  nombre: string;
  saldoTokens: number;
  superTokens: number;
}) {
  localStorage.setItem("fm_user", user.nombre);
  localStorage.setItem("fm_tokens", String(user.saldoTokens));
  localStorage.setItem("fm_super_tokens", String(user.superTokens));
  authVersion.value += 1;
}

async function refreshSession() {
  const token = getToken();
  if (!token) {
    return;
  }

  try {
    const response = await fetch(`${apiUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      logout();
      return;
    }

    const data = await response.json();
    saveSessionUser(data.user);
  } catch {
    tokenError.value = "No se pudo actualizar la sesión.";
  }
}

function goLogin() {
  router.push({ name: "login" });
}

function goSection(routeName: string) {
  if (!isAuthenticated.value) {
    return;
  }
  router.push({ name: routeName });
}

function logout() {
  localStorage.removeItem("fm_token");
  localStorage.removeItem("fm_user");
  localStorage.removeItem("fm_tokens");
  localStorage.removeItem("fm_super_tokens");
  authVersion.value += 1;
}

function openHotspot(id: string) {
  activeHotspotId.value = id;
}

function closeHotspot() {
  activeHotspotId.value = null;
}

function openTokenModal() {
  if (!isAuthenticated.value) {
    router.push({ name: "login" });
    return;
  }

  tokenMessage.value = "";
  tokenError.value = "";
  isTokenModalOpen.value = true;
}

function closeTokenModal() {
  isTokenModalOpen.value = false;
}

async function assignToken() {
  const token = getToken();
  if (!token) {
    router.push({ name: "login" });
    return;
  }

  tokenMessage.value = "";
  tokenError.value = "";
  isTokenActionLoading.value = true;

  try {
    const response = await fetch(`${apiUrl}/api/tokens/assign`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();

    if (!response.ok) {
      tokenError.value = data.message || "No se pudo asignar el token.";
      return;
    }

    saveSessionUser(data.user);
    tokenMessage.value = data.message;
  } catch {
    tokenError.value = "No se pudo conectar con el servidor.";
  } finally {
    isTokenActionLoading.value = false;
  }
}

async function convertSuperToken() {
  const token = getToken();
  if (!token) {
    router.push({ name: "login" });
    return;
  }

  tokenMessage.value = "";
  tokenError.value = "";
  isTokenActionLoading.value = true;

  try {
    const response = await fetch(`${apiUrl}/api/tokens/convert-super`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();

    if (!response.ok) {
      tokenError.value = data.message || "No se pudo convertir el SuperToken.";
      return;
    }

    saveSessionUser(data.user);
    tokenMessage.value = data.message;
  } catch {
    tokenError.value = "No se pudo conectar con el servidor.";
  } finally {
    isTokenActionLoading.value = false;
  }
}
</script>

<template>
  <div
    class="antialiased min-h-screen flex flex-col font-body-md crt-flicker relative"
  >
    <div class="fixed inset-0 scanlines z-50"></div>

    <nav
      class="bg-surface w-full border-b-4 border-on-surface shadow-[4px_4px_0px_0px_rgba(16,18,34,1)] relative z-40"
    >
      <div
        class="flex justify-between items-center w-full px-margin-mobile md:px-margin-desktop py-unit-4 max-w-[1280px] mx-auto"
      >
        <router-link
          to="/"
          class="font-headline-md text-headline-md text-secondary uppercase tracking-tighter flex items-center gap-2"
        >
          <span
            class="material-symbols-outlined"
            style="font-variation-settings: 'FILL' 1"
            >videogame_asset</span
          >
          PIXEL_DASH
        </router-link>

        <div
          class="hidden md:flex gap-unit-8 items-center font-headline-md text-headline-md"
        >
          <a
            class="text-secondary border-b-4 border-secondary pb-1 hover:text-tertiary transition-colors"
            href="#"
            >Panel</a
          >
          <button
            v-for="item in navItems"
            :key="item.routeName"
            type="button"
            class="pb-1 transition-colors"
            :class="
              isAuthenticated
                ? 'text-on-surface hover:text-tertiary'
                : 'cursor-not-allowed text-outline opacity-50'
            "
            :aria-disabled="!isAuthenticated"
            @click="goSection(item.routeName)"
          >
            {{ item.label }}
          </button>
        </div>

        <button
          v-if="!isAuthenticated"
          type="button"
          class="bg-primary text-on-primary border-2 border-on-primary px-unit-4 py-unit-2 font-label-md text-label-md uppercase btn-retro"
          @click="goLogin"
        >
          Iniciar Sesión
        </button>
        <div v-else class="flex items-center gap-unit-4">
          <div
            class="hidden lg:flex items-center gap-unit-4 font-label-md text-label-md uppercase text-on-surface"
          >
            <span>Tokens: {{ tokenBalance }}</span>
            <span>SuperTokens: {{ superTokenBalance }}</span>
          </div>
          <span
            class="hidden sm:inline font-label-md text-label-md text-on-surface uppercase"
          >
            {{ playerName }}
          </span>
          <button
            type="button"
            class="bg-surface-variant text-on-surface border-2 border-on-surface px-unit-4 py-unit-2 font-label-md text-label-md uppercase btn-retro"
            @click="logout"
          >
            Salir
          </button>
        </div>
      </div>
    </nav>

    <main
      class="flex-grow flex flex-col items-center justify-center p-margin-mobile md:p-margin-desktop w-full max-w-[1280px] mx-auto relative z-10"
    >
      <section
        class="w-full relative border-4 border-on-surface bg-surface-container overflow-hidden group aspect-[1672/941]"
      >
        <img
          :src="bedroomImg"
          alt="Habitación pixel art retro"
          class="absolute inset-0 w-full h-full object-cover pixelated z-0"
        />
        <div
          class="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent opacity-80 z-10 pointer-events-none"
        ></div>
        <button
          v-for="hotspot in hotspots"
          :key="hotspot.id"
          type="button"
          class="absolute z-20 cursor-pointer bg-transparent text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          :style="hotspot.style"
          :aria-label="`Abrir modal de ${hotspot.name}`"
          @click="openHotspot(hotspot.id)"
        ></button>
        <button
          type="button"
          class="absolute z-30 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          style="left: 33.4%; top: 85.5%; width: 7.2%; height: 9.8%"
          aria-label="Abrir modal de tokens"
          @click="openTokenModal"
        >
          <span
            class="flex h-14 w-14 items-center justify-center border-4 border-yellow-950 bg-yellow-300 font-headline-md text-headline-md text-yellow-950 shadow-[4px_4px_0px_0px_rgba(90,55,12,1)]"
            style="border-radius: 35% 45% 35% 45%; image-rendering: pixelated"
          >
            T
          </span>
        </button>
      </section>
    </main>

    <div
      v-if="activeHotspot"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-background/80 p-margin-mobile"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="`modal-title-${activeHotspot.id}`"
      @click.self="closeHotspot"
    >
      <div
        class="w-full max-w-md border-4 border-on-surface bg-surface pixel-shadow"
      >
        <div
          class="flex items-center justify-between border-b-4 border-on-surface bg-primary p-unit-4"
        >
          <h2
            :id="`modal-title-${activeHotspot.id}`"
            class="font-headline-md text-headline-md uppercase text-on-primary"
          >
            {{ activeHotspot.name }}
          </h2>
          <button
            type="button"
            class="material-symbols-outlined text-on-primary hover:text-tertiary"
            aria-label="Cerrar modal"
            @click="closeHotspot"
          >
            close
          </button>
        </div>
        <div class="min-h-40 p-unit-8"></div>
      </div>
    </div>

    <div
      v-if="isTokenModalOpen"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-background/80 p-margin-mobile"
      role="dialog"
      aria-modal="true"
      aria-labelledby="token-modal-title"
      @click.self="closeTokenModal"
    >
      <div
        class="w-full max-w-lg border-4 border-on-surface bg-surface pixel-shadow"
      >
        <div
          class="flex items-center justify-between border-b-4 border-on-surface bg-secondary p-unit-4"
        >
          <h2
            id="token-modal-title"
            class="font-headline-md text-headline-md uppercase text-on-secondary"
          >
            Tokens
          </h2>
          <button
            type="button"
            class="material-symbols-outlined text-on-secondary hover:text-primary"
            aria-label="Cerrar modal"
            @click="closeTokenModal"
          >
            close
          </button>
        </div>
        <div class="space-y-unit-4 p-unit-8">
          <div
            class="grid grid-cols-2 gap-unit-4 font-label-md text-label-md uppercase"
          >
            <div class="border-2 border-on-surface bg-surface-container p-unit-4">
              Tokens: {{ tokenBalance }}
            </div>
            <div class="border-2 border-on-surface bg-surface-container p-unit-4">
              SuperTokens: {{ superTokenBalance }}
            </div>
          </div>

          <p class="font-body-md text-body-md text-on-surface-variant">
            Asigna 1 token a {{ recipientName }}. Cuando acumules 20 tokens,
            puedes convertirlos en 1 SuperToken.
          </p>

          <p
            v-if="tokenMessage"
            class="border-2 border-secondary bg-secondary-container px-3 py-2 font-label-sm text-label-sm uppercase text-on-secondary-container"
          >
            {{ tokenMessage }}
          </p>
          <p
            v-if="tokenError"
            class="border-2 border-tertiary bg-tertiary-container px-3 py-2 font-label-sm text-label-sm uppercase text-on-tertiary-container"
          >
            {{ tokenError }}
          </p>

          <div class="grid gap-unit-4 sm:grid-cols-2">
            <button
              type="button"
              class="bg-primary px-unit-4 py-unit-3 font-label-md text-label-md uppercase text-on-primary pixel-border pixel-shadow disabled:opacity-60"
              :disabled="isTokenActionLoading"
              @click="assignToken"
            >
              Dar 1 token
            </button>
            <button
              type="button"
              class="bg-surface-variant px-unit-4 py-unit-3 font-label-md text-label-md uppercase text-on-surface pixel-border pixel-shadow disabled:opacity-60"
              :disabled="isTokenActionLoading || tokenBalance < 20"
              @click="convertSuperToken"
            >
              Convertir 20
            </button>
          </div>
        </div>
      </div>
    </div>

    <footer
      class="bg-surface-dim w-full border-t-4 border-on-surface relative z-40 mt-auto"
    >
      <div
        class="w-full py-unit-8 px-margin-mobile md:px-margin-desktop flex flex-col items-center gap-unit-2 max-w-[1280px] mx-auto"
      >
        <div class="font-headline-md text-headline-md text-primary">
          © 199X RETRO_SYSTEMS
        </div>
      </div>
    </footer>
  </div>
</template>
