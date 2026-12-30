<script setup lang="ts">
const props=defineProps<{name:string}>()
</script>
<template><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" v-html="icon(props.name)" /></template>
