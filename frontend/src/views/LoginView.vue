<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import bedroomImg from "../assets/bedroomvin.png";

const router = useRouter();
const username = ref("");
const password = ref("");
const remember = ref(false);
const isLoading = ref(false);
const errorMessage = ref("");
const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3001";

async function onLogin() {
  errorMessage.value = "";
  isLoading.value = true;

  try {
    const response = await fetch(`${apiUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: username.value,
        password: password.value,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      errorMessage.value = data.message || "No se pudo iniciar sesión.";
      return;
    }

    localStorage.setItem("fm_token", data.token);
    localStorage.setItem("fm_user", data.user.nombre);
    localStorage.setItem("fm_tokens", String(data.user.saldoTokens));
    localStorage.setItem("fm_super_tokens", String(data.user.superTokens));
    router.push({ name: "landing" });
  } catch {
    errorMessage.value = "No se pudo conectar con el servidor.";
  } finally {
    isLoading.value = false;
  }
}
</script>

<template>
  <div
    class="bg-background text-on-background font-body-md h-screen w-screen overflow-hidden flex flex-col md:flex-row"
  >
    <div class="hidden md:block md:w-[65%] h-full border-r-4 border-on-surface">
      <img
        :src="bedroomImg"
        alt="Habitación pixel art retro"
        class="w-full h-full object-cover pixelated"
      />
    </div>

    <div
      class="w-full md:w-[35%] h-full bg-surface-container flex flex-col justify-center px-margin-mobile md:px-margin-desktop py-unit-8 overflow-y-auto"
    >
      <div class="max-w-md mx-auto w-full space-y-unit-8">
        <div class="text-center space-y-unit-2">
          <h1
            class="font-headline-xl text-headline-lg-mobile md:text-headline-xl text-primary uppercase tracking-tighter"
          >
            PIXEL_DASH
          </h1>
          <p class="font-body-lg text-body-lg text-on-surface-variant">
            INICIAR CONEXIÓN
          </p>
        </div>

        <div class="bg-surface border-4 border-primary pixel-shadow p-unit-8 relative">
          <div
            class="absolute top-0 left-0 w-full h-2 bg-secondary border-b-2 border-primary"
          ></div>

          <form class="space-y-unit-4 mt-unit-4" @submit.prevent="onLogin">
            <p
              v-if="errorMessage"
              class="border-2 border-tertiary bg-tertiary-container px-3 py-2 font-label-sm text-label-sm uppercase text-on-tertiary-container"
            >
              {{ errorMessage }}
            </p>

            <div class="space-y-unit-2">
              <label
                class="font-label-md text-label-md text-secondary block uppercase"
                for="username"
                >ID DE JUGADOR</label
              >
              <div class="relative">
                <span
                  class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
                  >person</span
                >
                <input
                  id="username"
                  v-model="username"
                  class="w-full retro-input text-on-surface pl-10 pr-4 py-2 font-label-md text-label-md"
                  placeholder="Ingresa tu usuario"
                  type="text"
                  autocomplete="username"
                />
              </div>
            </div>

            <div class="space-y-unit-2">
              <label
                class="font-label-md text-label-md text-secondary block uppercase"
                for="password"
                >CÓDIGO SECRETO</label
              >
              <div class="relative">
                <span
                  class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
                  >lock</span
                >
                <input
                  id="password"
                  v-model="password"
                  class="w-full retro-input text-on-surface pl-10 pr-4 py-2 font-label-md text-label-md"
                  placeholder="Ingresa tu contraseña"
                  type="password"
                  autocomplete="current-password"
                />
              </div>
            </div>

            <div class="flex items-center justify-between pt-unit-2">
              <div class="flex items-center gap-2 cursor-pointer group">
                <div
                  class="relative flex items-center justify-center w-5 h-5 border-2 border-secondary bg-background group-hover:border-tertiary transition-colors"
                >
                  <input
                    id="remember"
                    v-model="remember"
                    class="absolute inset-0 opacity-0 cursor-pointer peer"
                    type="checkbox"
                  />
                  <div class="w-3 h-3 bg-primary hidden peer-checked:block"></div>
                </div>
                <label
                  class="font-label-sm text-label-sm text-on-surface cursor-pointer select-none"
                  for="remember"
                  >RECORDARME</label
                >
              </div>
              <a
                class="font-label-sm text-label-sm text-tertiary hover:text-primary transition-colors underline decoration-2 underline-offset-4"
                href="#"
                >OLVIDASTE EL CÓDIGO?</a
              >
            </div>

            <button
              class="w-full bg-primary text-on-primary border-2 border-on-surface font-label-md text-label-md py-3 uppercase tracking-widest pixel-shadow pixel-btn-active mt-unit-4 transition-all"
              type="submit"
              :disabled="isLoading"
            >
              {{ isLoading ? "ENTRANDO..." : "ENTRAR [START]" }}
            </button>
          </form>
        </div>

        <div
          class="text-center font-label-sm text-label-sm text-on-surface-variant space-y-2 mt-unit-8"
        >
          <p>
            JUGADOR NUEVO?
            <a
              class="text-secondary hover:text-primary transition-colors underline decoration-2 underline-offset-4"
              href="#"
              >REGÍSTRATE AQUÍ</a
            >
          </p>
          <p>
            <router-link
              to="/"
              class="text-outline hover:text-on-surface transition-colors"
              >← VOLVER A LA ZONA</router-link
            >
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
