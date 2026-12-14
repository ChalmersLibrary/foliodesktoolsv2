<template>
  <!-- <div>{{ shelfList.length }}</div> -->
  <div v-if="shelfList.length > 0">
    <p>{{ shelfList.length }} <span v-if="shelfList.length == 1">bok</span><else v-else>böcker</else> att rensa från reservationshyllan.</p>
    <div class="shelfList avoidPageBreak" v-for="request in sortedShelfList" :key="request.id">
      <!-- Sortera på namn -->
      <span>Reservationsnummer: </span>
      <strong>{{ request.requester?.middleName }}</strong><br />
      <span>Titel:</span> {{ request.instance?.title }}
       <!-- ({{request.item.barcode }}) -->
       <br />
      <span>Barcode: </span> {{ request.item?.barcode }}<br />
      <span>Lånetyp: </span>
      <strong v-if="isHighlightedLoanType(request.item?.loanType)">{{ request.item.loanType }}</strong>
      <span v-else>{{ request.item?.loanType ?? '-' }}</span>
      <br />
      <!-- <strong>CallNumber:</strong> {{ request.item.callNumber }}
      {{request.item.callNumberComponents.suffix}}<br /> -->
      <span>Request status: </span> {{ request.status }} <br />
      <span>Hold shelf expiration: </span>
      <span v-if="request.holdShelfExpirationDate != undefined">{{ request.holdShelfExpirationDate.substring(0, 10) }}</span>
      <span v-else>-</span>
      <br />
    </div>
  </div>
</template>

<script setup lang="ts">
  const props = defineProps({
    shelfList: {
      type: Object,
      required: true
    }
  })
  const { shelfList } = props
  const sortedShelfList = shelfList.sort((a,b) => {
    a = (a.requester?.middleName ?? '').toLowerCase()
    b = (b.requester?.middleName ?? '').toLowerCase()
    return a < b ? -1 : a > b ? 1 : 0
  })
</script>

<style scoped>
  .shelfList {
    margin: 0.5rem;
  }
</style>