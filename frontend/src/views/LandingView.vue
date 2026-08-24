<script setup lang="ts">
import { useRouter } from "vue-router";
import bedroomImg from "../assets/bedroomvin.png";

const router = useRouter();

function goLogin() {
  router.push({ name: "login" });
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
            >Dashboard</a
          >
          <a
            class="text-on-surface pb-1 hover:text-tertiary transition-colors"
            href="#"
            >Inventory</a
          >
          <a
            class="text-on-surface pb-1 hover:text-tertiary transition-colors"
            href="#"
            >Guild</a
          >
          <a
            class="text-on-surface pb-1 hover:text-tertiary transition-colors"
            href="#"
            >Settings</a
          >
        </div>

        <button
          type="button"
          class="bg-primary text-on-primary border-2 border-on-primary px-unit-4 py-unit-2 font-label-md text-label-md uppercase btn-retro"
          @click="goLogin"
        >
          Iniciar Sesión
        </button>
      </div>
    </nav>

    <main
      class="flex-grow flex flex-col items-center justify-center p-margin-mobile md:p-margin-desktop w-full max-w-[1280px] mx-auto relative z-10"
    >
      <section
        class="w-full h-[60vh] md:h-[80vh] relative border-4 border-on-surface bg-surface-container overflow-hidden group"
      >
        <img
          :src="bedroomImg"
          alt="Retro bedroom pixel art"
          class="absolute inset-0 w-full h-full object-cover pixelated z-0"
        />
        <div
          class="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent opacity-80 z-10 pointer-events-none"
        ></div>
        <div
          class="absolute bottom-0 left-0 w-full p-unit-4 md:p-unit-8 z-20 flex flex-col items-start gap-unit-4"
        >
          <div
            class="bg-surface-container border-2 border-on-surface p-unit-4 inline-block shadow-[4px_4px_0px_0px_rgba(16,18,34,1)]"
          >
            <h1
              class="font-headline-xl text-headline-lg-mobile md:text-headline-xl text-primary uppercase"
            >
              Welcome to the Zone
            </h1>
            <p
              class="font-label-md text-label-md text-on-surface-variant mt-2 max-w-md"
            >
              Press start to begin your journey. A cozy place for retro
              aesthetics and pixel-perfect designs.
            </p>
          </div>
        </div>
      </section>
    </main>

    <footer
      class="bg-surface-dim w-full border-t-4 border-on-surface relative z-40 mt-auto"
    >
      <div
        class="w-full py-unit-8 px-margin-mobile md:px-margin-desktop flex flex-col items-center gap-unit-2 max-w-[1280px] mx-auto"
      >
        <div
          class="flex gap-unit-4 font-label-sm text-label-sm text-outline mb-unit-4"
        >
          <a class="hover:text-on-surface transition-colors" href="#">Manual</a>
          <span class="text-outline-variant">|</span>
          <a class="hover:text-on-surface transition-colors" href="#">Privacy</a>
          <span class="text-outline-variant">|</span>
          <a class="hover:text-on-surface transition-colors" href="#">Support</a>
        </div>
        <div class="font-headline-md text-headline-md text-primary">
          © 199X RETRO_SYSTEMS
        </div>
      </div>
    </footer>
  </div>
</template>
