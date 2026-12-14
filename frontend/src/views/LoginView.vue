<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import bedroomImg from "../assets/bedroomvin.png";

const router = useRouter();
const mode = ref<"login" | "forgot">("login");
const username = ref("");
const password = ref("");
const showPassword = ref(false);
const remember = ref(false);
const isLoading = ref(false);
const errorMessage = ref("");
const successMessage = ref("");

const resetEmail = ref("");
const resetCode = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const codeSent = ref(false);

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3005";

async function onLogin() {
  if (isLoading.value) return;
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

async function requestResetCode() {
  if (isLoading.value) return;
  errorMessage.value = "";
  successMessage.value = "";
  isLoading.value = true;
  try {
    const response = await fetch(`${apiUrl}/api/auth/password/request-code`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: resetEmail.value, username: resetEmail.value }),
    });
    const data = await response.json();
    if (!response.ok) {
      errorMessage.value = data.message || "No se pudo enviar el código.";
      return;
    }
    codeSent.value = true;
    successMessage.value = data.message;
  } catch {
    errorMessage.value = "No se pudo conectar con el servidor.";
  } finally {
    isLoading.value = false;
  }
}

async function confirmReset() {
  if (isLoading.value) return;
  errorMessage.value = "";
  successMessage.value = "";
  if (newPassword.value !== confirmPassword.value) {
    errorMessage.value = "Las contraseñas no coinciden.";
    return;
  }
  isLoading.value = true;
  try {
    const response = await fetch(`${apiUrl}/api/auth/password/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: resetEmail.value,
        username: resetEmail.value,
        code: resetCode.value,
        newPassword: newPassword.value,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      errorMessage.value = data.message || "No se pudo cambiar la contraseña.";
      return;
    }
    successMessage.value = data.message;
    mode.value = "login";
    codeSent.value = false;
    resetCode.value = "";
    newPassword.value = "";
    confirmPassword.value = "";
  } catch {
    errorMessage.value = "No se pudo conectar con el servidor.";
  } finally {
    isLoading.value = false;
  }
}

function openForgot() {
  mode.value = "forgot";
  errorMessage.value = "";
  successMessage.value = "";
  resetEmail.value = username.value;
}

function backToLogin() {
  mode.value = "login";
  errorMessage.value = "";
  successMessage.value = "";
  codeSent.value = false;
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
            {{ mode === "login" ? "INICIAR CONEXIÓN" : "RECUPERAR CÓDIGO" }}
          </p>
        </div>

        <div class="bg-surface border-4 border-primary pixel-shadow p-unit-8 relative">
          <div
            class="absolute top-0 left-0 w-full h-2 bg-secondary border-b-2 border-primary"
          ></div>

          <!-- LOGIN -->
          <form
            v-if="mode === 'login'"
            class="space-y-unit-4 mt-unit-4"
            @submit.prevent="onLogin"
          >
            <p
              v-if="errorMessage"
              role="alert"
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

            <div class="space-y-unit-2">
              <label
                class="font-label-md text-secondary block uppercase"
                for="username"
                >ID DE JUGADOR</label
              >
              <input
                id="username"
                v-model="username"
                class="w-full retro-input pl-4 pr-4 py-2 font-label-md"
                placeholder="Andrea o Henry"
                type="text"
                autocomplete="username"
                required
              />
            </div>

            <div class="space-y-unit-2">
              <label
                class="font-label-md text-secondary block uppercase"
                for="password"
                >CÓDIGO SECRETO</label
              >
              <div class="relative">
                <input
                  id="password"
                  v-model="password"
                  class="w-full retro-input pl-4 pr-12 py-2 font-label-md"
                  placeholder="Contraseña"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  required
                />
                <button
                  type="button"
                  class="absolute right-1 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center text-secondary"
                  @click="showPassword = !showPassword"
                >
                  <span class="material-symbols-outlined">
                    {{ showPassword ? "visibility_off" : "visibility" }}
                  </span>
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between pt-unit-2">
              <label class="flex items-center gap-2 font-label-sm uppercase">
                <input v-model="remember" type="checkbox" class="accent-[#ffb780]" />
                Recordarme
              </label>
              <button
                type="button"
                class="font-label-sm uppercase text-tertiary underline"
                @click="openForgot"
              >
                ¿Olvidaste la contraseña?
              </button>
            </div>

            <button
              class="w-full bg-primary text-on-primary border-2 border-on-surface font-label-md py-3 uppercase pixel-shadow pixel-btn-active mt-unit-4"
              type="submit"
              :disabled="isLoading"
            >
              {{ isLoading ? "ENTRANDO..." : "ENTRAR [START]" }}
            </button>
          </form>

          <!-- FORGOT -->
          <div v-else class="space-y-unit-4 mt-unit-4">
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

            <p class="font-label-sm text-on-surface-variant">
              Escribe tu usuario o Gmail. Te enviamos un código de 6 dígitos.
            </p>
            <input
              v-model="resetEmail"
              class="w-full retro-input px-3 py-2"
              placeholder="Andrea / Henry / correo"
            />
            <button
              type="button"
              class="w-full bg-secondary px-4 py-3 font-label-md uppercase text-on-secondary disabled:opacity-50"
              :disabled="isLoading"
              @click="requestResetCode"
            >
              Enviar código
            </button>

            <template v-if="codeSent">
              <input
                v-model="resetCode"
                class="w-full retro-input px-3 py-2"
                placeholder="Código"
                maxlength="6"
              />
              <input
                v-model="newPassword"
                type="password"
                class="w-full retro-input px-3 py-2"
                placeholder="Nueva contraseña"
              />
              <input
                v-model="confirmPassword"
                type="password"
                class="w-full retro-input px-3 py-2"
                placeholder="Confirmar"
              />
              <button
                type="button"
                class="w-full bg-primary px-4 py-3 font-label-md uppercase text-on-primary disabled:opacity-50"
                :disabled="isLoading"
                @click="confirmReset"
              >
                Cambiar contraseña
              </button>
            </template>

            <button
              type="button"
              class="w-full font-label-sm uppercase text-outline underline"
              @click="backToLogin"
            >
              ← Volver al login
            </button>
          </div>
        </div>

        <div class="text-center font-label-sm text-on-surface-variant">
          <router-link to="/" class="text-outline hover:text-on-surface">
            ← VOLVER A LA ZONA
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>
