// Server-only initialization. Never import this from client composables.
export default defineNitroPlugin(()=>{try{prepareWorkspace()}catch(error){console.error('[blog] initialization:',error instanceof Error?error.message:'failed');throw error}})
