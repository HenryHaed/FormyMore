import { createRouter, createWebHistory } from "vue-router";
import LandingView from "../views/LandingView.vue";
import LoginView from "../views/LoginView.vue";
import InventoryView from "../views/InventoryView.vue";
import CoupleView from "../views/CoupleView.vue";
import SettingsView from "../views/SettingsView.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", name: "landing", component: LandingView },
    { path: "/login", name: "login", component: LoginView },
    {
      path: "/inventario",
      name: "inventario",
      component: InventoryView,
      meta: { requiresAuth: true },
    },
    {
      path: "/pareja",
      name: "pareja",
      component: CoupleView,
      meta: { requiresAuth: true },
    },
    {
      path: "/ajustes",
      name: "ajustes",
      component: SettingsView,
      meta: { requiresAuth: true },
    },
  ],
});

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !localStorage.getItem("fm_token")) {
    return { name: "login" };
  }
  return true;
});

export default router;
