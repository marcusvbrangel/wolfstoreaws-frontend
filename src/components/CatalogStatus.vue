<script setup lang="ts">
import { useProductStore } from '@/stores/productStore';
const catalog = useProductStore();
</script>

<template>
  <section v-if="catalog.status === 'idle' || catalog.status === 'loading'" class="empty-state" role="status" aria-live="polite">
    <div class="catalog-spinner" aria-hidden="true"></div>
    <h3>Carregando catálogo...</h3>
    <p>A primeira consulta ao backend pode levar alguns segundos.</p>
  </section>
  <section v-else-if="catalog.status === 'error'" class="empty-state" role="alert">
    <h3>Catálogo indisponível</h3>
    <p>{{ catalog.error }}</p>
    <button class="button button-primary" type="button" @click="catalog.loadCatalog()">Tentar novamente</button>
  </section>
</template>
