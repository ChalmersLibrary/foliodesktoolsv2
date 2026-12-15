<template>
  <div class="noprint" v-if="finishedLoading">
    <span>Senast uppdaterad: <span>{{ updateTime }}</span></span><span class="btn reload" @click="getSlips()">Uppdatera</span>
  </div>
  <div class="noprint librarylist" v-if="requests.length > 0">
    <span class="btn bottom-margin" :class="{active: lib == selectedLibrary}" v-for="lib in libs" :key="lib" @click="select(lib)">{{lib}}</span>
  </div>
  <!-- <div v-else><img src="/assets/1481.gif" alt=""></div> -->
  <!-- <div v-if="finishedLoading && selectedLibrary"> -->
  <div v-if="finishedLoading">
    <div class="noprint bottom-margin">
      <span class="btn" @click="print()">Skriv ut</span>
      <!-- <label for="separatePages">
        <input
          type="checkbox"
          name="separatePages"
          id="separatePages"
          v-model="separatePages"
        />
        Separate Pages
      </label> -->
    </div>
    <div>Antal reservationer: {{ filteredRequests.length }} <span class="noprint">({{ pickedCount }} hämtade)</span></div>
    <p></p>
    <div class="request avoidPageBreak" :class="{ picked: picked.has(request.id) }" v-for="request in filteredRequests" :key="request.id">
      <span
        class="btn pickBtn noprint"
        :class="{ active: picked.has(request.id) }"
        role="checkbox"
        :aria-checked="picked.has(request.id)"
        tabindex="0"
        @click="togglePicked(request.id)"
        @keydown.enter.prevent="togglePicked(request.id)"
        @keydown.space.prevent="togglePicked(request.id)"
      >{{ picked.has(request.id) ? '☑ Hämtad' : '☐ Skall hämtas' }}</span>
      <div>
        <span>Location: </span>
        <strong>{{ request.item.location.name }}</strong>
        <!-- <span>{{ request.item.location.libraryName }}</span> -->
      </div>
      <div>
        <span>Callnumber: </span>
        <strong>
          {{ request.item.callNumber }}
          {{request.item.callNumberComponents?.suffix}}
        </strong>
      </div>
      <div>
        <span>Title: </span> <span>{{ request.instance.title }}</span>
      </div>
      <div>
        <div class="authors">
          <span>Author: </span>
          <span
            v-for="author in request.instance.contributorNames"
            :key="author.name"
          >{{ author.name }}</span>
        </div>
      </div>
      <div v-if="request.instance.editions!=null">
        <span>Edition: </span>
        <span>{{ request.instance.editions[0] }}</span>
      </div>
      <!-- <div>
        {{ request.instance.editions!=null?request.instance.editions[0]:'Null' }}
        <pre>{{ JSON.stringify(request.instance,null,2)}}</pre>
      </div> -->
      <div>
        <span>Barcode: </span>
        <strong>{{ request.item.barcode }}</strong>
      </div>
      <div>
        <span>Loan type: </span>
        <strong v-if="isHighlightedLoanType(request.item.loanType)">{{ request.item.loanType }}</strong>
        <span v-else>{{ request.item.loanType ?? '-' }}</span>
      </div>
      <div>
        <span>Status: </span>
        <strong v-if="request.item.status == 'In process'">{{ request.item.status }}</strong>
        <span v-else>{{ request.item.status }}</span>
      </div>
      <div>
        <span>Pickup at: </span>
        <span>
          {{ request.pickupServicePoint.name }}
        </span>
      </div>
      <div>
        <span>Requester: </span>
        <span>
          <!-- {{ request.requester.lastName }} {{ request.requester.firstName }} --> {{ request.requester.middleName }}
          <!-- -- {{ request.requester.patronGroup.group}} -->
        </span>
      </div>
      <div v-if="request.item.location.libraryName == 'Bibliotekssystem'">
        <strong>Request ID</strong>
        <span><a target="_blank" :href="instanceLink(request.id)">{{  request.id }}</a></span>
      </div>
      <div v-if="separatePages" class="pagebreak"></div>
    </div>
  </div>
  <div v-else-if="errorMessage" class="error">
    {{ errorMessage }} <span class="btn reload" @click="getSlips()">Försök igen</span>
  </div>
  <div v-else><img src="/assets/1481.gif" alt=""></div>
  <!-- <div v-else-if="!selectedLibrary && updated && requests && requests.length>0">Select a library above.</div>
  <div v-else-if="updated">Nothing paged</div> -->
  <PageHelp class="noprint" />
</template>

<script setup>
  const selectedLibrary = ref(null)
  const finishedLoading = ref(false)
  const updated = ref()
  const requests = ref([])
  const errorMessage = ref(null)
  const separatePages = ref()
  const libs = computed(() => {
    let libraries = [...new Set(requests.value.map(req => req.item.location.libraryName))]
    return libraries
  })
  // Avbockade (hämtade) request-id:n sparas i webbläsaren så att de överlever en uppdatering
  const PICKED_KEY = 'pagingSlips.picked'
  const picked = ref(new Set())

  const loadPicked = () => {
    try {
      picked.value = new Set(JSON.parse(localStorage.getItem(PICKED_KEY) ?? '[]'))
    } catch {
      picked.value = new Set()
    }
  }

  const savePicked = () => {
    localStorage.setItem(PICKED_KEY, JSON.stringify([...picked.value]))
  }

  const togglePicked = (id) => {
    const next = new Set(picked.value)
    next.has(id) ? next.delete(id) : next.add(id)
    picked.value = next
    savePicked()
  }

  // Ta bort avbockningar för reservationer som inte längre finns i listan
  const prunePicked = (currentIds) => {
    const next = new Set([...picked.value].filter(id => currentIds.has(id)))
    if (next.size !== picked.value.size) {
      picked.value = next
      savePicked()
    }
  }

  const pickedCount = computed(() => filteredRequests.value.filter(request => picked.value.has(request.id)).length)

  const updateTime = computed(() => new Date(updated.value).toLocaleTimeString())
  const filteredRequests = computed(() => {
    // Saknade värden behandlas som tom sträng så att jämförelsen blir konsekvent
    const compare = (x, y) => (x ?? '').localeCompare(y ?? '')
    return requests.value.filter(request => request.item.location.libraryName === selectedLibrary.value).sort((a,b) => {
      return compare(a.item.location?.name, b.item.location?.name)
        || compare(a.item.callNumber, b.item.callNumber)
        || compare(a.item.callNumberComponents?.suffix, b.item.callNumberComponents?.suffix)
    })
  })

  const print = () => {
    window.print()
  }
  
  const getSlips = async () => {
    updated.value = Date.now()
    finishedLoading.value = false
    errorMessage.value = null
    requests.value=[]
    // const { data: slips } = await useFetch('/api/getPagingSlips', {server: false})
    let slips
    try {
      slips = await $fetch('/api/getPagingSlips')
    } catch (error) {
      errorMessage.value = handleFetchError(error)
      return
    }

    // Rensa bara om hämtningen lyckades, annars skulle alla avbockningar försvinna vid ett fel
    if (Array.isArray(slips)) {
      prunePicked(new Set(slips.map(request => request.id)))
    }

    requests.value = slips.filter(request => {
      if (request.item !== undefined && request.item.status !== 'Missing') {
        return request
      }
    })

    finishedLoading.value = true
  }
  
  const select = (lib) => {
    selectedLibrary.value = lib
  }

  onMounted(async () => {
    loadPicked()
    await getSlips()
  })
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
  .active {
    background: #364497;
    color: white;
  }
  .librarylist {
    margin-bottom: 1rem;
  }
  .request {
    margin-bottom: 1rem;
    padding: .3rem;
    border-radius: 5px;
  }
  .error {
    color: red;
  }
  .pickBtn {
    margin-left: 0;
  }
  .picked {
    background-color: #e6e6e6;
  }

</style>