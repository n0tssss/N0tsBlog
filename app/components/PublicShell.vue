<script setup lang="ts">
const {data}=await useSite()
if(import.meta.server&&data.value&&!data.value.header?.length)throw createError({statusCode:404,statusMessage:'Page Not Found'})
</script>
<template>
  <SiteChrome v-if="data" :config="data.config" :menus="data.header" :footer="data.footer"><slot/></SiteChrome>
  <slot v-else/>
</template>
