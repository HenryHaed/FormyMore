<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import AcuarioOverlay from "../components/AcuarioOverlay.vue";
import CartasModal from "../components/CartasModal.vue";
import TelevisorModal from "../components/TelevisorModal.vue";
import BateriaModal from "../components/BateriaModal.vue";
import CamaraModal from "../components/CamaraModal.vue";
import PizzaModal from "../components/PizzaModal.vue";
import LibreroModal from "../components/LibreroModal.vue";
import TableroModal from "../components/TableroModal.vue";
import bedroomImg from "../assets/bedroomvin.png";
import cartasImg from "../assets/cartas.png";
import bateriaImg from "../assets/bateria.png";
import tokenImg from "../assets/token.png";
import camaraImg from "../assets/camara.png";
import acuarioImg from "../assets/acuario.png";
import televisorImg from "../assets/televisor.png";
import libreroImg from "../assets/librero.png";
import pizzaImg from "../assets/pizza.png";
import tableroImg from "../assets/tablero.png";

const router = useRouter();
const activeHotspotId = ref<string | null>(null);
const isAcuarioOpen = ref(false);
const isCartasOpen = ref(false);
const isTelevisorOpen = ref(false);
const isBateriaOpen = ref(false);
const isCamaraOpen = ref(false);
const isPizzaOpen = ref(false);
const isLibreroOpen = ref(false);
const isTableroOpen = ref(false);
const isTokenModalOpen = ref(false);
const tokenMessage = ref("");
const tokenError = ref("");
const isTokenActionLoading = ref(false);
const authVersion = ref(0);
const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3005";

const navItems = [{ label: "Ajustes", routeName: "ajustes" }] as const;

const hotspots = [
  {
    id: "puerta",
    name: "Puerta",
    style: { left: "8.6%", top: "20.8%", width: "8.9%", height: "35.1%" },
  },
  {
    id: "archivadores",
    name: "Librero",
    style: { left: "24.3%", top: "12.1%", width: "10.0%", height: "41.2%" },
    image: libreroImg,
    imageStyle: {
      left: "-30.9%",
      top: "-5.0%",
      width: "161.1%",
      height: "105.5%",
    },
  },
  {
    id: "cartas",
    name: "Cartas",
    style: { left: "7.6%", top: "60.8%", width: "14.4%", height: "11.1%" },
    image: cartasImg,
    imageStyle: {
      left: "-9.6%",
      top: "-63.3%",
      width: "113.8%",
      height: "204.9%",
    },
  },
  {
    id: "pizza",
    name: "Pizza",
    style: { left: "34.1%", top: "55.6%", width: "11.8%", height: "17.2%" },
    image: pizzaImg,
    imageStyle: {
      left: "-10.8%",
      top: "-8.4%",
      width: "116.9%",
      height: "117.7%",
    },
  },
  {
    id: "televisor",
    name: "Televisor",
    style: { left: "44.5%", top: "19.2%", width: "10.4%", height: "19.0%" },
    image: televisorImg,
    imageStyle: {
      left: "-18.7%",
      top: "-8.9%",
      width: "137.6%",
      height: "114.7%",
    },
  },
  {
    id: "acuario",
    name: "Acuario",
    style: { left: "63.2%", top: "29.9%", width: "7.0%", height: "11.5%" },
    image: acuarioImg,
    imageStyle: {
      left: "-32.5%",
      top: "-12.8%",
      width: "165.1%",
      height: "124.1%",
    },
  },
  {
    id: "camara",
    name: "Cámara",
    style: { left: "68.5%", top: "37.4%", width: "5.3%", height: "8.2%" },
    image: camaraImg,
    imageStyle: {
      left: "-18.1%",
      top: "-33.0%",
      width: "130.5%",
      height: "154.2%",
    },
  },
  {
    id: "tablero",
    name: "Tablero de corcho",
    style: { left: "81.6%", top: "13.1%", width: "13.8%", height: "31.0%" },
    image: tableroImg,
    imageStyle: {
      left: "-30.4%",
      top: "-2.5%",
      width: "161.4%",
      height: "102.7%",
    },
  },
  {
    id: "instrumentos",
    name: "Batería",
    style: { left: "73.2%", top: "37.5%", width: "21.5%", height: "43.5%" },
    image: bateriaImg,
    imageStyle: {
      left: "-13.5%",
      top: "-1.5%",
      width: "127%",
      height: "103%",
    },
  },
] as const;

const roomViewport = ref<HTMLElement | null>(null);
const isMobileRoom = ref(false);
const selectedObjectIndex = ref(-1);
const roomObjects = [
  ...hotspots.filter((hotspot) => "image" in hotspot),
  { id: "tokens", name: "Tokens", style: { left: "31.8%", top: "62.2%", width: "5.6%", height: "10.0%" } },
];
const selectedObject = computed(() => roomObjects[selectedObjectIndex.value]);
let mobileQuery: MediaQueryList;
let roomResizeObserver: ResizeObserver;

function syncMobileRoom() {
  isMobileRoom.value = mobileQuery.matches;
  selectedObjectIndex.value = isMobileRoom.value ? 0 : -1;
  if (isMobileRoom.value) void centerSelectedObject(false);
  else roomViewport.value?.scrollTo(0, 0);
}

async function navigateObject(direction: number) {
  const count = roomObjects.length;
  selectedObjectIndex.value = selectedObjectIndex.value < 0
    ? (direction > 0 ? 0 : count - 1)
    : (selectedObjectIndex.value + direction + count) % count;
  await centerSelectedObject();
}

async function centerSelectedObject(animate = true) {
  await nextTick();
  const viewport = roomViewport.value;
  const object = selectedObject.value;
  if (!viewport || !object || !isMobileRoom.value) return;
  const scene = viewport.firstElementChild as HTMLElement;
  viewport.scrollTo({
    left: scene.clientWidth * (parseFloat(object.style.left) + parseFloat(object.style.width) / 2) / 100 - viewport.clientWidth / 2,
    top: scene.clientHeight * (parseFloat(object.style.top) + parseFloat(object.style.height) / 2) / 100 - viewport.clientHeight / 2,
    behavior: !animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
}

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
  mobileQuery = window.matchMedia("(max-width: 767px)");
  syncMobileRoom();
  mobileQuery.addEventListener("change", syncMobileRoom);
  roomResizeObserver = new ResizeObserver(() => {
    void centerSelectedObject(false);
  });
  if (roomViewport.value) roomResizeObserver.observe(roomViewport.value);
  void refreshSession();
});

onUnmounted(() => {
  mobileQuery?.removeEventListener("change", syncMobileRoom);
  roomResizeObserver?.disconnect();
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

/** Toda función del sistema de pareja exige sesión activa. */
function requireAuth() {
  if (!isAuthenticated.value) {
    goLogin();
    return false;
  }
  return true;
}

function goSection(routeName: string) {
  if (!requireAuth()) return;
  router.push({ name: routeName });
}

function logout() {
  localStorage.removeItem("fm_token");
  localStorage.removeItem("fm_user");
  localStorage.removeItem("fm_tokens");
  localStorage.removeItem("fm_super_tokens");
  authVersion.value += 1;
  isCartasOpen.value = false;
  isAcuarioOpen.value = false;
  isTelevisorOpen.value = false;
  isBateriaOpen.value = false;
  isCamaraOpen.value = false;
  isPizzaOpen.value = false;
  isLibreroOpen.value = false;
  isTableroOpen.value = false;
  isTokenModalOpen.value = false;
  activeHotspotId.value = null;
}

function onTokensUpdated(user: {
  nombre: string;
  saldoTokens: number;
  superTokens: number;
}) {
  saveSessionUser(user);
}

function isAcuarioHotspot(id: string) {
  const hotspot = hotspots.find((item) => item.id === id);
  if (!hotspot) return false;
  const label = `${hotspot.id} ${hotspot.name}`.toLowerCase();
  return label.includes("acuario") || label.includes("pescera");
}

function openHotspot(id: string) {
  if (!requireAuth()) return;

  if (isAcuarioHotspot(id)) {
    isAcuarioOpen.value = true;
    return;
  }

  if (id === "cartas") {
    isCartasOpen.value = true;
    return;
  }
  if (id === "televisor") {
    isTelevisorOpen.value = true;
    return;
  }
  if (id === "instrumentos") {
    isBateriaOpen.value = true;
    return;
  }
  if (id === "camara") {
    isCamaraOpen.value = true;
    return;
  }
  if (id === "pizza") {
    isPizzaOpen.value = true;
    return;
  }
  if (id === "archivadores") {
    isLibreroOpen.value = true;
    return;
  }
  if (id === "tablero") {
    isTableroOpen.value = true;
    return;
  }

  activeHotspotId.value = id;
}

function closeHotspot() {
  activeHotspotId.value = null;
}

function closeAcuario() {
  isAcuarioOpen.value = false;
}

function closeCartas() {
  isCartasOpen.value = false;
}

function handleUnauthorized() {
  logout();
  goLogin();
}

function openTokenModal() {
  if (!requireAuth()) return;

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
        class="flex flex-wrap gap-3 justify-between items-center w-full px-margin-mobile md:px-margin-desktop py-unit-4 max-w-[1280px] mx-auto"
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
      class="flex-grow flex flex-col items-center justify-center px-2 py-4 md:p-margin-desktop w-full max-w-[1280px] mx-auto relative z-10"
    >
      <section
        class="w-full min-w-0 border-4 border-on-surface bg-surface-container"
        aria-label="Habitación interactiva"
      >
        <div
          ref="roomViewport"
          class="room-viewport"
        >
        <div class="room-scene relative w-full aspect-[1672/941]">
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
          class="group/hotspot absolute z-20 cursor-pointer bg-transparent text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          :style="hotspot.style"
          :class="{ 'room-object-selected': isMobileRoom && selectedObject?.id === hotspot.id }"
          :aria-label="`Abrir modal de ${hotspot.name}`"
          @click="openHotspot(hotspot.id)"
        >
          <img
            v-if="'image' in hotspot && hotspot.image"
            :src="hotspot.image"
            :alt="hotspot.name"
            class="object-highlight pointer-events-none absolute max-w-none select-none pixelated"
            :style="hotspot.imageStyle"
          />
        </button>
        <button
          type="button"
          class="group/hotspot absolute z-30 flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          style="left: 31.8%; top: 62.2%; width: 5.6%; height: 10.0%"
          aria-label="Abrir modal de tokens"
          :class="{ 'room-object-selected': isMobileRoom && selectedObject?.id === 'tokens' }"
          @click="openTokenModal"
        >
          <img
            :src="tokenImg"
            alt="Token"
            class="object-highlight pointer-events-none select-none pixelated w-full h-full object-contain"
          />
        </button>
        </div>
        </div>
      </section>
      <div v-if="isMobileRoom" class="room-controls w-full mt-4 space-y-3" aria-label="Navegación de la habitación">
        <p class="text-center font-label-md" aria-live="polite" aria-atomic="true">
          {{ selectedObject ? `${selectedObject.name} · ${selectedObjectIndex + 1}/${roomObjects.length}` : 'Recorre los objetos de la habitación' }}
        </p>
        <div class="grid grid-cols-2 gap-3">
          <button type="button" class="room-control" @click="navigateObject(-1)">← Anterior</button>
          <button type="button" class="room-control" @click="navigateObject(1)">Siguiente →</button>
        </div>
      </div>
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
        <div class="space-y-3 p-unit-8">
          <p class="font-body-md text-on-surface-variant">
            Esta zona aún no tiene acciones. Usa Cartas, Cámara, Televisor,
            Batería, Pizza, Librero o Acuario.
          </p>
        </div>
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

    <AcuarioOverlay
      :open="isAcuarioOpen"
      :api-url="apiUrl"
      @close="closeAcuario"
    />

    <CartasModal
      :open="isCartasOpen"
      :api-url="apiUrl"
      :get-token="getToken"
      @close="closeCartas"
      @unauthorized="handleUnauthorized"
    />
    <TelevisorModal
      :open="isTelevisorOpen"
      :api-url="apiUrl"
      :get-token="getToken"
      @close="isTelevisorOpen = false"
      @unauthorized="handleUnauthorized"
    />
    <BateriaModal
      :open="isBateriaOpen"
      :api-url="apiUrl"
      :get-token="getToken"
      @close="isBateriaOpen = false"
      @unauthorized="handleUnauthorized"
    />
    <CamaraModal
      :open="isCamaraOpen"
      :api-url="apiUrl"
      :get-token="getToken"
      :on-tokens-updated="onTokensUpdated"
      @close="isCamaraOpen = false"
      @unauthorized="handleUnauthorized"
    />
    <PizzaModal
      :open="isPizzaOpen"
      :api-url="apiUrl"
      :get-token="getToken"
      @close="isPizzaOpen = false"
      @unauthorized="handleUnauthorized"
    />
    <LibreroModal
      :open="isLibreroOpen"
      :api-url="apiUrl"
      :get-token="getToken"
      @close="isLibreroOpen = false"
      @unauthorized="handleUnauthorized"
    />
    <TableroModal
      :open="isTableroOpen"
      :api-url="apiUrl"
      :get-token="getToken"
      @close="isTableroOpen = false"
      @unauthorized="handleUnauthorized"
    />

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
