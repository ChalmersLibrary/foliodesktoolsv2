<template>
  <div class="shelf">
    <div class="servicepoints noprint">
      <span class="btn" :class="{active: library.id == selectedLibrary}" @click="libSelect(library.id)" v-for="library in libraries" :key="library.id"> {{library.name}} </span>
    </div>
    <div v-if="finishedLoading">
      <span class="noprint">
        <span class="btn" @click="print()">Skriv ut</span>
        <span class="btn reload" @click="getShelfList()"> Uppdatera </span> <span>Senast uppdaterad: {{ updated.toLocaleTimeString("sv-SE") }}</span>
      </span>
      <ShelfClearceList class="avoidPageBreak" :shelfList="shelfList" />
    </div>
    <div v-if="errorMessage" class="error">
      {{ errorMessage }} <span class="btn reload" @click="getShelfList()">Försök igen</span>
    </div>
    <div v-else-if="!finishedLoading && selectedLibrary">
      <img src="/assets/1481.gif" alt="">
    </div>
    <ShelfHelp class="noprint" />
  </div>
</template>

<script setup lang="ts">
  const library:any = ref()
  const selectedLibrary = ref(null)
  const finishedLoading = ref(false)
  const updated = ref()
  const shelfList = ref([])
  const shelfTotal = ref()
  const errorMessage = ref(null)
  
  const { data: libraries } = await useFetch('/api/getServicePoints')
  
  const libSelect = (id:any) => {
    selectedLibrary.value = id
    getShelfList()
  }

  const print = () => {
    window.print()
  }
  

  const getShelfList = async () => {
    finishedLoading.value = false
    errorMessage.value = null
    updated.value = new Date()
    let shelfListResponse:any
    try {
      shelfListResponse = await $fetch(`/api/getShelfList/${selectedLibrary.value}`)
    } catch (error) {
      errorMessage.value = handleFetchError(error)
      return
    }
    shelfList.value = shelfListResponse.requests
    shelfTotal.value = shelfListResponse.totalRecords
    finishedLoading.value = true
  }
</script>

<style scoped>
  .btn {
    border: 1px solid black;
    border-radius: 5px;
    padding: .2rem;
    margin: .3rem;
    cursor: pointer;
    display: inline-block;
  }
  .reload {
    background-color: #04aa6d;
    color: white;
  }
  .error {
    color: red;
  }
  .active {
    background: #364497;
    color: white;
  }
</style>