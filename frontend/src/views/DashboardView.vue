<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import bedroomImg from "../assets/bedroomvin.png";

const router = useRouter();
const playerName = computed(
  () => localStorage.getItem("fm_user") || "PLAYER_1"
);

function logout() {
  localStorage.removeItem("fm_auth");
  localStorage.removeItem("fm_user");
  router.push({ name: "landing" });
}
</script>

<template>
  <div
    class="font-body-md text-body-md bg-background antialiased overflow-x-hidden min-h-screen flex flex-col md:flex-row"
  >
    <div class="fixed inset-0 scanlines z-50"></div>

    <nav
      class="hidden md:flex bg-surface-container text-primary font-label-md text-label-md h-full border-r-4 border-on-surface shadow-[4px_0px_0px_0px_rgba(16,18,34,1)] fixed left-0 top-0 w-64 flex-col gap-unit-4 p-unit-4 z-40"
    >
      <div class="flex flex-col items-center gap-unit-2 mb-unit-8 mt-unit-4">
        <div
          class="w-24 h-24 pixel-border pixel-shadow bg-surface-variant overflow-hidden mb-2"
        >
          <img
            :src="bedroomImg"
            alt="User Pixel Avatar"
            class="w-full h-full object-cover pixelated"
          />
        </div>
        <h2
          class="font-headline-md text-headline-md text-primary tracking-tighter uppercase truncate max-w-full px-2"
        >
          {{ playerName }}
        </h2>
        <p class="font-label-sm text-label-sm text-on-surface-variant uppercase">
          LVL 99 MAGE
        </p>
      </div>

      <ul class="flex flex-col gap-unit-2 flex-grow w-full">
        <li>
          <a
            class="flex items-center gap-unit-4 px-unit-4 py-unit-2 bg-secondary-container text-on-secondary-container border-2 border-on-secondary-container shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:scale-95 transition-transform w-full"
            href="#"
          >
            <span
              class="material-symbols-outlined"
              style="font-variation-settings: 'FILL' 1"
              >home</span
            >
            <span class="uppercase">Home</span>
          </a>
        </li>
        <li>
          <a
            class="flex items-center gap-unit-4 px-unit-4 py-unit-2 text-on-surface-variant hover:bg-surface-variant hover:text-on-primary-container active:scale-95 transition-transform w-full border-2 border-transparent"
            href="#"
          >
            <span class="material-symbols-outlined">swords</span>
            <span class="uppercase">Quests</span>
          </a>
        </li>
        <li>
          <a
            class="flex items-center gap-unit-4 px-unit-4 py-unit-2 text-on-surface-variant hover:bg-surface-variant hover:text-on-primary-container active:scale-95 transition-transform w-full border-2 border-transparent"
            href="#"
          >
            <span class="material-symbols-outlined">shopping_cart</span>
            <span class="uppercase">Shop</span>
          </a>
        </li>
        <li>
          <a
            class="flex items-center gap-unit-4 px-unit-4 py-unit-2 text-on-surface-variant hover:bg-surface-variant hover:text-on-primary-container active:scale-95 transition-transform w-full border-2 border-transparent"
            href="#"
          >
            <span class="material-symbols-outlined">equalizer</span>
            <span class="uppercase">Stats</span>
          </a>
        </li>
      </ul>

      <div class="mt-auto w-full space-y-unit-2">
        <button
          type="button"
          class="w-full py-unit-2 bg-primary text-on-primary font-label-md text-label-md uppercase pixel-border pixel-shadow hover:bg-primary-fixed-dim active:translate-x-1 active:translate-y-1 active:shadow-none transition-all"
        >
          START QUEST
        </button>
        <button
          type="button"
          class="w-full py-unit-2 bg-surface-variant text-on-surface font-label-md text-label-md uppercase border-2 border-on-surface hover:text-tertiary active:translate-x-1 active:translate-y-1 transition-all"
          @click="logout"
        >
          LOGOUT
        </button>
      </div>
    </nav>

    <header
      class="md:hidden bg-surface text-primary font-headline-md text-headline-md w-full border-b-4 border-on-surface shadow-[4px_4px_0px_0px_rgba(16,18,34,1)] flex justify-between items-center px-margin-mobile py-unit-4 fixed top-0 left-0 z-40"
    >
      <div
        class="font-headline-md text-headline-md text-secondary uppercase tracking-tighter"
      >
        PIXEL_DASH
      </div>
      <button
        type="button"
        class="material-symbols-outlined text-primary hover:text-tertiary transition-colors"
        @click="logout"
      >
        logout
      </button>
    </header>

    <main
      class="flex-grow md:ml-64 pt-20 md:pt-0 p-margin-mobile md:p-margin-desktop min-h-screen bg-background relative z-10 w-full"
    >
      <div
        class="max-w-[1280px] mx-auto grid grid-cols-4 md:grid-cols-12 gap-gutter"
      >
        <div class="col-span-4 md:col-span-12 mb-unit-8">
          <h1
            class="font-headline-xl text-headline-lg-mobile md:text-headline-xl text-primary uppercase mb-unit-2"
          >
            Dashboard
          </h1>
          <p class="font-body-lg text-body-lg text-on-surface-variant">
            System ready. Awaiting command.
          </p>
        </div>

        <div
          class="col-span-4 md:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-unit-4 mb-unit-8"
        >
          <div
            class="col-span-2 bg-surface-container pixel-border pixel-shadow p-unit-4 flex flex-col justify-between h-32 relative overflow-hidden group hover:-translate-y-1 hover:shadow-[4px_8px_0px_0px_rgba(16,18,34,1)] transition-all"
          >
            <div class="flex justify-between items-start">
              <span class="font-label-md text-label-md text-secondary uppercase"
                >EXP Gained</span
              >
              <span class="material-symbols-outlined text-secondary"
                >trending_up</span
              >
            </div>
            <div class="font-headline-lg text-headline-lg text-on-surface mt-auto">
              24,500
            </div>
            <div
              class="absolute -bottom-4 -right-4 w-16 h-16 bg-secondary-container opacity-20 transform rotate-45 group-hover:scale-125 transition-transform"
            ></div>
          </div>

          <div
            class="col-span-1 bg-surface-container pixel-border pixel-shadow p-unit-4 flex flex-col justify-between h-32 hover:-translate-y-1 transition-all"
          >
            <span class="font-label-sm text-label-sm text-tertiary uppercase"
              >HP Level</span
            >
            <div class="font-headline-md text-headline-md text-on-surface">
              95%
            </div>
            <div
              class="w-full h-4 bg-surface-container-lowest pixel-border mt-2 flex"
            >
              <div class="w-11/12 h-full bg-tertiary"></div>
            </div>
          </div>

          <div
            class="col-span-1 bg-surface-container pixel-border pixel-shadow p-unit-4 flex flex-col justify-between h-32 hover:-translate-y-1 transition-all"
          >
            <span class="font-label-sm text-label-sm text-primary uppercase"
              >MP Level</span
            >
            <div class="font-headline-md text-headline-md text-on-surface">
              60%
            </div>
            <div
              class="w-full h-4 bg-surface-container-lowest pixel-border mt-2 flex"
            >
              <div class="w-3/5 h-full bg-primary"></div>
            </div>
          </div>
        </div>

        <div class="col-span-4 md:col-span-4 mb-unit-8 flex flex-col gap-unit-4">
          <button
            type="button"
            class="w-full py-unit-4 px-unit-4 bg-surface-container pixel-border pixel-shadow text-left flex items-center justify-between hover:bg-surface-variant active:translate-x-1 active:translate-y-1 active:shadow-none transition-all group"
          >
            <span
              class="font-label-md text-label-md text-on-surface uppercase group-hover:text-primary"
              >Save State</span
            >
            <span
              class="material-symbols-outlined text-on-surface-variant group-hover:text-primary"
              >save</span
            >
          </button>
          <button
            type="button"
            class="w-full py-unit-4 px-unit-4 bg-surface-container pixel-border pixel-shadow text-left flex items-center justify-between hover:bg-surface-variant active:translate-x-1 active:translate-y-1 active:shadow-none transition-all group"
          >
            <span
              class="font-label-md text-label-md text-on-surface uppercase group-hover:text-secondary"
              >Load State</span
            >
            <span
              class="material-symbols-outlined text-on-surface-variant group-hover:text-secondary"
              >folder_open</span
            >
          </button>
        </div>

        <div
          class="col-span-4 md:col-span-6 bg-surface-container pixel-border pixel-shadow mb-unit-8 flex flex-col"
        >
          <div class="bg-secondary p-unit-2 border-b-4 border-on-surface">
            <h3
              class="font-headline-md text-headline-md text-on-secondary uppercase"
            >
              Recent Activity
            </h3>
          </div>
          <div
            class="p-unit-4 flex-grow flex flex-col gap-unit-4 max-h-[400px] overflow-y-auto pixel-inset bg-surface-container-low mx-unit-2 mb-unit-2 mt-unit-2"
          >
            <div
              class="flex gap-unit-4 items-start border-b-2 border-surface-variant pb-unit-2"
            >
              <div
                class="w-8 h-8 bg-tertiary-container pixel-border flex items-center justify-center flex-shrink-0"
              >
                <span
                  class="material-symbols-outlined text-on-tertiary-container text-sm"
                  >swords</span
                >
              </div>
              <div>
                <p class="font-label-md text-label-md text-on-surface">
                  Defeated Slime Boss
                </p>
                <p
                  class="font-label-sm text-label-sm text-on-surface-variant uppercase mt-1"
                >
                  Area: The Dark Woods - 2 hrs ago
                </p>
              </div>
            </div>
            <div
              class="flex gap-unit-4 items-start border-b-2 border-surface-variant pb-unit-2"
            >
              <div
                class="w-8 h-8 bg-secondary-container pixel-border flex items-center justify-center flex-shrink-0"
              >
                <span
                  class="material-symbols-outlined text-on-secondary-container text-sm"
                  >shopping_cart</span
                >
              </div>
              <div>
                <p class="font-label-md text-label-md text-on-surface">
                  Purchased Health Potion x5
                </p>
                <p
                  class="font-label-sm text-label-sm text-on-surface-variant uppercase mt-1"
                >
                  Merchant: Old Man - 5 hrs ago
                </p>
              </div>
            </div>
            <div
              class="flex gap-unit-4 items-start border-b-2 border-surface-variant pb-unit-2"
            >
              <div
                class="w-8 h-8 bg-primary-container pixel-border flex items-center justify-center flex-shrink-0"
              >
                <span
                  class="material-symbols-outlined text-on-primary-container text-sm"
                  >explore</span
                >
              </div>
              <div>
                <p class="font-label-md text-label-md text-on-surface">
                  Discovered Hidden Area
                </p>
                <p
                  class="font-label-sm text-label-sm text-on-surface-variant uppercase mt-1"
                >
                  Area: Crystal Caverns - 1 day ago
                </p>
              </div>
            </div>
          </div>
        </div>

        <div
          class="col-span-4 md:col-span-6 bg-surface-container pixel-border pixel-shadow mb-unit-8 flex flex-col"
        >
          <div
            class="bg-primary p-unit-2 border-b-4 border-on-surface flex justify-between items-center"
          >
            <h3
              class="font-headline-md text-headline-md text-on-primary uppercase"
            >
              Inventory
            </h3>
            <a
              class="font-label-sm text-label-sm text-on-primary underline uppercase hover:text-on-primary-fixed-variant"
              href="#"
              >View All</a
            >
          </div>
          <div class="p-unit-4 flex-grow grid grid-cols-4 gap-unit-2">
            <div
              class="aspect-square bg-surface-container-lowest pixel-inset flex items-center justify-center group hover:bg-surface-variant cursor-pointer transition-colors relative"
            >
              <span
                class="material-symbols-outlined text-tertiary text-3xl group-hover:scale-110 transition-transform"
                >water_drop</span
              >
              <span
                class="absolute bottom-1 right-1 font-label-sm text-label-sm text-on-surface"
                >x5</span
              >
            </div>
            <div
              class="aspect-square bg-surface-container-lowest pixel-inset flex items-center justify-center group hover:bg-surface-variant cursor-pointer transition-colors"
            >
              <span
                class="material-symbols-outlined text-primary text-3xl group-hover:scale-110 transition-transform"
                >map</span
              >
            </div>
            <div
              class="aspect-square bg-surface-container-lowest pixel-inset flex items-center justify-center group hover:bg-surface-variant cursor-pointer transition-colors"
            >
              <span
                class="material-symbols-outlined text-secondary text-3xl group-hover:scale-110 transition-transform"
                >key</span
              >
            </div>
            <div
              class="aspect-square bg-surface-container-lowest pixel-inset flex items-center justify-center group hover:bg-surface-variant cursor-pointer transition-colors relative"
            >
              <span
                class="material-symbols-outlined text-outline text-3xl group-hover:scale-110 transition-transform"
                >album</span
              >
              <span
                class="absolute bottom-1 right-1 font-label-sm text-label-sm text-on-surface"
                >x2</span
              >
            </div>
            <div
              v-for="n in 4"
              :key="n"
              class="aspect-square bg-surface-container-lowest pixel-inset"
            ></div>
          </div>
        </div>

        <div
          class="col-span-4 md:col-span-12 h-32 bg-surface-container-highest pixel-border flex items-center justify-center overflow-hidden relative group"
        >
          <div
            class="absolute inset-0 opacity-50"
            style="
              background-image: url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjMmQzMjVhIiBmaWxsLW9wYWNpdHk9IjAuNSIvPgo8L3N2Zz4=');
            "
          ></div>
          <h2
            class="font-headline-xl text-headline-lg-mobile md:text-headline-xl text-surface-container-lowest z-10 mix-blend-overlay uppercase tracking-widest group-hover:tracking-[0.5em] transition-all duration-700"
          >
            RETRO_SYSTEMS
          </h2>
        </div>
      </div>
    </main>

    <footer
      class="w-full bg-surface-dim text-outline font-label-sm text-label-sm border-t-4 border-on-surface py-unit-8 px-margin-desktop flex flex-col items-center gap-unit-2 md:pl-[280px] z-30"
    >
      <div class="font-headline-md text-headline-md text-outline mb-unit-2">
        PIXEL_DASH
      </div>
      <ul class="flex gap-unit-4 uppercase">
        <li>
          <a class="hover:text-on-surface transition-colors" href="#">Manual</a>
        </li>
        <li>
          <a class="hover:text-on-surface transition-colors" href="#">Privacy</a>
        </li>
        <li>
          <a class="hover:text-on-surface transition-colors" href="#">Support</a>
        </li>
      </ul>
      <p class="mt-unit-4">© 199X RETRO_SYSTEMS</p>
    </footer>
  </div>
</template>
