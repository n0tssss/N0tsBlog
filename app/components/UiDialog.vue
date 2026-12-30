<script setup lang="ts">
const props = defineProps<{open:boolean,title:string,description?:string,wide?:boolean}>()
const emit = defineEmits<{close:[]}>()
let previous: HTMLElement | null = null
const root=ref<HTMLElement>()
function key(e:KeyboardEvent) {
  if(e.key==='Escape'){emit('close');return}
  if(e.key!=='Tab'||!root.value)return
  const focusable=[...root.value.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]')]
  const first=focusable[0],last=focusable.at(-1)
  if(!first||!last)return
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
}
watch(()=>props.open,async(open)=>{
  if(!import.meta.client)return
  if(open){previous=document.activeElement as HTMLElement;document.body.style.overflow='hidden';await nextTick();root.value?.querySelector<HTMLElement>('input:not([readonly]),select,textarea,button')?.focus()}
  else{document.body.style.overflow='';previous?.focus()}
},{flush:'post'})
onBeforeUnmount(()=>{if(import.meta.client&&props.open)document.body.style.overflow=''})
</script>
<template>
  <Teleport to="body">
    <div v-if="open" class="workspace modalshell" @mousedown.self="emit('close')">
      <section ref="root" class="dialog" :class="{wide}" role="dialog" aria-modal="true" :aria-label="title" @keydown="key">
        <header class="dialog-head"><h2>{{title}}</h2><p v-if="description">{{description}}</p><button class="x" type="button" aria-label="关闭" @click="emit('close')"><UiIcon name="close"/></button></header>
        <div class="dialog-body"><slot/></div>
        <footer v-if="$slots.footer" class="dialog-foot"><slot name="footer"/></footer>
      </section>
    </div>
  </Teleport>
</template>
