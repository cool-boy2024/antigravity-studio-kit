/**
 * Host half of dsh-plugin-hakimi-studio (DeepSeek Harness Cordis plugin).
 * Pure UI surface plugin: registers in the Host Cordis Loader so dsh-client-modules
 * discovers and serves exports["./client"] to the Web & Desktop UI with full HMR support.
 * Note: Named exports only (no default export), per DeepSeek Harness Loader conventions.
 */

export const name = 'dsh-plugin-hakimi-studio'

export function apply() {
  // Browser-side UI mounts via exports["./client"] (dsh.client platform: "web").
}
