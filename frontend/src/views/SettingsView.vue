<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";

const router = useRouter();
const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3005";

const userName = ref("");
const userEmail = ref("");
const partnerName = ref("");
const smtpConfigured = ref(false);
const isSuperuser = ref(false);
const acuarioMode = ref<"local" | "blob">("local");

const videoFile = ref<File | null>(null);
const videoInput = ref<HTMLInputElement | null>(null);
const videoMsg = ref("");
const videoErr = ref("");
const videoLoading = ref(false);

const code = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const passMsg = ref("");
const passErr = ref("");
const codeSent = ref(false);
const passLoading = ref(false);

const verifyUser = ref("");
const verifyPass = ref("");
const revealErr = ref("");
const revealLoading = ref(false);
const revealed = ref<Array<{ nombre: string; correo: string; password: string }> | null>(
  null
);

function getToken() {
  return localStorage.getItem("fm_token");
}

function authHeaders(json = true) {
  const token = getToken();
  if (!token) {
    router.push({ name: "login" });
    return null;
  }
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (json) headers["Content-Type"] = "application/json";
  return headers;
}

async function loadMe() {
  const headers = authHeaders();
  if (!headers) return;
  const res = await fetch(`${apiUrl}/api/settings/me`, { headers });
  if (res.status === 401) {
    router.push({ name: "login" });
    return;
  }
  const data = await res.json();
  if (!res.ok) return;
  userName.value = data.user?.nombre || "";
  userEmail.value = data.user?.correo || "";
  partnerName.value = data.pareja?.nombre || "";
  smtpConfigured.value = Boolean(data.smtpConfigured);
  isSuperuser.value = Boolean(data.isSuperuser);
  acuarioMode.value = data.acuarioUploadMode === "blob" ? "blob" : "local";
}

function onVideoPick(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] || null;
  videoErr.value = "";
  videoMsg.value = "";
  if (!file) {
    videoFile.value = null;
    return;
  }
  if (!file.type.startsWith("video/")) {
    videoErr.value = "Solo videos.";
    videoFile.value = null;
    return;
  }
  if (file.size > 30 * 1024 * 1024) {
    videoErr.value = "El video supera 30 MB.";
    videoFile.value = null;
    return;
  }
  videoFile.value = file;
}

async function uploadAcuarioVideo() {
  const token = getToken();
  if (!token || !videoFile.value) {
    videoErr.value = "Selecciona un video (máx. 30 MB).";
    return;
  }
  videoLoading.value = true;
  videoErr.value = "";
  videoMsg.value = "";
  try {
    if (acuarioMode.value === "blob") {
      const { upload } = await import("@vercel/blob/client");
      await upload("acuario/acuario.mp4", videoFile.value, {
        access: "public",
        multipart: true,
        handleUploadUrl: `${apiUrl}/api/settings/acuario-video/upload`,
        headers: { Authorization: `Bearer ${token}` },
      });
      videoMsg.value =
        "Video del acuario reemplazado. El anterior se sobrescribió (un solo archivo).";
    } else {
      const headers = authHeaders(false);
      if (!headers) return;
      const body = new FormData();
      body.append("video", videoFile.value);
      const res = await fetch(`${apiUrl}/api/settings/acuario-video`, {
        method: "POST",
        headers,
        body,
      });
      const data = await res.json();
      if (res.status === 401) {
        router.push({ name: "login" });
        return;
      }
      if (!res.ok) {
        videoErr.value = data.message || "No se pudo subir.";
        return;
      }
      videoMsg.value = data.message;
    }
    videoFile.value = null;
    if (videoInput.value) videoInput.value.value = "";
  } catch (error) {
    videoErr.value =
      error instanceof Error
        ? error.message
        : "No se pudo conectar con el servidor.";
  } finally {
    videoLoading.value = false;
  }
}

async function requestPasswordCode() {
  const headers = authHeaders();
  if (!headers) return;
  passLoading.value = true;
  passErr.value = "";
  passMsg.value = "";
  try {
    const res = await fetch(`${apiUrl}/api/settings/password/request-code`, {
      method: "POST",
      headers,
    });
    const data = await res.json();
    if (res.status === 401) {
      router.push({ name: "login" });
      return;
    }
    if (!res.ok) {
      passErr.value = data.message || "No se pudo enviar el código.";
      return;
    }
    codeSent.value = true;
    passMsg.value = data.message;
  } catch {
    passErr.value = "No se pudo conectar con el servidor.";
  } finally {
    passLoading.value = false;
  }
}

async function confirmPasswordChange() {
  const headers = authHeaders();
  if (!headers) return;
  if (newPassword.value !== confirmPassword.value) {
    passErr.value = "Las contraseñas no coinciden.";
    return;
  }
  passLoading.value = true;
  passErr.value = "";
  passMsg.value = "";
  try {
    const res = await fetch(`${apiUrl}/api/settings/password/confirm`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        code: code.value,
        newPassword: newPassword.value,
      }),
    });
    const data = await res.json();
    if (res.status === 401) {
      router.push({ name: "login" });
      return;
    }
    if (!res.ok) {
      passErr.value = data.message || "No se pudo cambiar.";
      return;
    }
    passMsg.value = data.message;
    code.value = "";
    newPassword.value = "";
    confirmPassword.value = "";
    codeSent.value = false;
  } catch {
    passErr.value = "No se pudo conectar con el servidor.";
  } finally {
    passLoading.value = false;
  }
}

async function revealAccounts() {
  const headers = authHeaders();
  if (!headers) return;
  revealLoading.value = true;
  revealErr.value = "";
  revealed.value = null;
  try {
    const res = await fetch(`${apiUrl}/api/settings/superuser/reveal`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        username: verifyUser.value,
        password: verifyPass.value,
      }),
    });
    const data = await res.json();
    if (res.status === 401) {
      if (data.message === "Credenciales incorrectas.") {
        revealErr.value = data.message;
        return;
      }
      router.push({ name: "login" });
      return;
    }
    if (!res.ok) {
      revealErr.value = data.message || "No autorizado.";
      return;
    }
    revealed.value = data.accounts || [];
    verifyPass.value = "";
  } catch {
    revealErr.value = "No se pudo conectar con el servidor.";
  } finally {
    revealLoading.value = false;
  }
}

function hideAccounts() {
  revealed.value = null;
}

onMounted(() => {
  void loadMe();
});
</script>

<template>
  <section
    class="min-h-screen bg-background px-margin-mobile py-unit-8 text-on-background md:px-margin-desktop"
  >
    <div class="mx-auto max-w-3xl space-y-8">
      <router-link
        to="/"
        class="font-label-md uppercase text-secondary hover:text-primary"
      >
        ← Volver
      </router-link>

      <div>
        <h1 class="font-headline-xl uppercase text-primary">Ajustes</h1>
        <p class="mt-2 font-label-md uppercase text-on-surface-variant">
          {{ userName }}
          <span v-if="partnerName"> · pareja: {{ partnerName }}</span>
        </p>
      </div>

      <section class="border-4 border-on-surface bg-surface pixel-shadow">
        <header class="border-b-4 border-on-surface bg-primary px-4 py-3">
          <h2 class="font-headline-md uppercase text-on-primary">
            Video del acuario
          </h2>
        </header>
        <div class="space-y-4 p-6">
          <p class="font-body-md text-on-surface-variant">
            Reemplaza el video del acuario por completo (el anterior se elimina
            para ahorrar espacio). Máximo <strong>30 MB</strong> (mp4
            recomendado).
          </p>
          <input
            ref="videoInput"
            type="file"
            accept="video/*"
            class="font-label-sm"
            @change="onVideoPick"
          />
          <p v-if="videoFile" class="font-label-sm text-on-surface">
            {{ videoFile.name }} ·
            {{ (videoFile.size / (1024 * 1024)).toFixed(1) }} MB
          </p>
          <p
            v-if="videoErr"
            class="border-2 border-tertiary px-3 py-2 font-label-sm uppercase text-tertiary"
          >
            {{ videoErr }}
          </p>
          <p
            v-if="videoMsg"
            class="border-2 border-secondary px-3 py-2 font-label-sm uppercase text-secondary"
          >
            {{ videoMsg }}
          </p>
          <button
            type="button"
            class="bg-primary px-4 py-3 font-label-md uppercase text-on-primary pixel-border pixel-shadow disabled:opacity-50"
            :disabled="!videoFile || videoLoading"
            @click="uploadAcuarioVideo"
          >
            {{ videoLoading ? "Subiendo…" : "Guardar video del acuario" }}
          </button>
        </div>
      </section>

      <section
        v-if="isSuperuser"
        class="border-4 border-on-surface bg-surface pixel-shadow"
      >
        <header class="border-b-4 border-on-surface bg-tertiary-container px-4 py-3">
          <h2 class="font-headline-md uppercase text-on-tertiary-container">
            Superusuario
          </h2>
        </header>
        <div class="space-y-4 p-6">
          <p class="font-body-md text-on-surface-variant">
            Vuelve a ingresar tus credenciales de sesión para ver usuario y
            contraseña de ambas cuentas.
          </p>
          <input
            v-model="verifyUser"
            class="w-full retro-input px-3 py-2"
            placeholder="Usuario (Henry)"
            autocomplete="username"
          />
          <input
            v-model="verifyPass"
            type="password"
            class="w-full retro-input px-3 py-2"
            placeholder="Contraseña"
            autocomplete="current-password"
          />
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="bg-primary px-4 py-3 font-label-md uppercase text-on-primary pixel-border pixel-shadow disabled:opacity-50"
              :disabled="revealLoading"
              @click="revealAccounts"
            >
              {{ revealLoading ? "Verificando…" : "Verificar y mostrar" }}
            </button>
            <button
              v-if="revealed"
              type="button"
              class="border-2 border-on-surface px-4 py-3 font-label-md uppercase"
              @click="hideAccounts"
            >
              Ocultar
            </button>
          </div>
          <p
            v-if="revealErr"
            class="border-2 border-tertiary px-3 py-2 font-label-sm uppercase text-tertiary"
          >
            {{ revealErr }}
          </p>
          <div v-if="revealed" class="space-y-3">
            <div
              v-for="account in revealed"
              :key="account.nombre"
              class="border-2 border-on-surface bg-surface-container p-4"
            >
              <p class="font-label-md uppercase text-primary">
                {{ account.nombre }}
              </p>
              <p class="mt-2 font-label-sm text-on-surface">
                Usuario: {{ account.nombre }}
              </p>
              <p class="font-label-sm text-on-surface">
                Correo: {{ account.correo }}
              </p>
              <p class="font-label-sm text-on-surface">
                Contraseña: {{ account.password }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        v-if="!isSuperuser"
        class="border-4 border-on-surface bg-surface pixel-shadow"
      >
        <header class="border-b-4 border-on-surface bg-secondary px-4 py-3">
          <h2 class="font-headline-md uppercase text-on-secondary">
            Cambiar contraseña
          </h2>
        </header>
        <div class="space-y-4 p-6">
          <p class="font-body-md text-on-surface-variant">
            Código por correo a
            <span class="text-secondary">{{ userEmail }}</span
            >.
          </p>
          <p
            v-if="!smtpConfigured"
            class="border-2 border-tertiary px-3 py-2 font-label-sm uppercase text-tertiary"
          >
            SMTP no configurado en el servidor.
          </p>
          <button
            type="button"
            class="bg-secondary px-4 py-3 font-label-md uppercase text-on-secondary pixel-border pixel-shadow disabled:opacity-50"
            :disabled="passLoading || !smtpConfigured"
            @click="requestPasswordCode"
          >
            Enviar código al correo
          </button>
          <div v-if="codeSent" class="grid gap-3">
            <input
              v-model="code"
              class="retro-input px-3 py-2"
              placeholder="Código de 6 dígitos"
              maxlength="6"
            />
            <input
              v-model="newPassword"
              type="password"
              class="retro-input px-3 py-2"
              placeholder="Nueva contraseña (mín. 8)"
            />
            <input
              v-model="confirmPassword"
              type="password"
              class="retro-input px-3 py-2"
              placeholder="Confirmar contraseña"
            />
            <button
              type="button"
              class="bg-primary px-4 py-3 font-label-md uppercase text-on-primary pixel-border pixel-shadow disabled:opacity-50"
              :disabled="passLoading"
              @click="confirmPasswordChange"
            >
              Confirmar cambio
            </button>
          </div>
          <p
            v-if="passErr"
            class="border-2 border-tertiary px-3 py-2 font-label-sm uppercase text-tertiary"
          >
            {{ passErr }}
          </p>
          <p
            v-if="passMsg"
            class="border-2 border-secondary px-3 py-2 font-label-sm uppercase text-secondary"
          >
            {{ passMsg }}
          </p>
        </div>
      </section>
    </div>
  </section>
</template>
