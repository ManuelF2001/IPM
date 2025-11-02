<script setup>
// Aqui você importa tudo dentro de UM script só
import Navbar from './components/NavBar.vue'
</script>

<template>
  <div id="app">
    <Navbar />
    <main>
      <router-view />
    </main>
  </div>
</template>

<style scoped>
#app {
  font-family: 'Arial', sans-serif;
  text-align: center;
  width: 100%;
  margin: 0 auto;
  padding: 0;
  box-sizing: border-box;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: white;
}

main {
  padding: 0;
  width: 100%;
  height: 90vh;
}
</style>

