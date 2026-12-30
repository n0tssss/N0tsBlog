// Authentication is fetched lazily on manage routes. Public shell and list can
// hydrate without waiting for an unrelated session request.
export default defineNuxtPlugin(()=>{})
