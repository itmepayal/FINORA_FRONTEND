import { router, type Href } from "expo-router";

/** Go back when a route was pushed; otherwise replace it with a safe landing route. */
export function safeBack(fallback: Href) {
  if (router.canGoBack()) {
    router.back();
    return;
  }

  router.replace(fallback);
}
