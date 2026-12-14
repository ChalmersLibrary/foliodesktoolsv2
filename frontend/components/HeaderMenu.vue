<template>
  <header class="noprint">
    <div class="topnav" :class="{ responsive: menuOpen, nonProduction: isNonProduction }" :title="isNonProduction ? `Miljö: ${environment}` : undefined">
      <nuxt-link class="navlink" to="/">Hem</nuxt-link>
      <nuxt-link class="navlink" v-if="authenticated" to="/pinreset">PIN-kod</nuxt-link>
      <nuxt-link class="navlink" v-if="authenticated" to="/slips">Framplockning</nuxt-link>
      <nuxt-link class="navlink" v-if="authenticated" to="/shelf">Rensa reservationshyllan</nuxt-link>
      <nuxt-link class="navlink" v-if="authenticated" to="https://account.lib.chalmers.se/admin/" target="_blank">Skapa konto</nuxt-link>
      <nuxt-link class="navlink" v-if="authenticated" to="/about">Om</nuxt-link>

      <nuxt-link v-if="!authenticated" class="navlink loginBtn floatRight" to="/login">Logga in</nuxt-link>
      <nuxt-link v-else class="navlink loginBtn floatRight" @click="logout">Logga ut</nuxt-link>
      <a id="toggleLink" @click="menuOpen = !menuOpen">
        <svg id="burger" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path fill-rule="evenodd" clip-rule="evenodd" d="M4 5C3.44772 5 3 5.44772 3 6C3 6.55228 3.44772 7 4 7H20C20.5523 7 21 6.55228 21 6C21 5.44772 20.5523 5 20 5H4ZM7 12C7 11.4477 7.44772 11 8 11H20C20.5523 11 21 11.4477 21 12C21 12.5523 20.5523 13 20 13H8C7.44772 13 7 12.5523 7 12ZM13 18C13 17.4477 13.4477 17 14 17H20C20.5523 17 21 17.4477 21 18C21 18.5523 20.5523 19 20 19H14C13.4477 19 13 18.5523 13 18Z" fill="#000000"/>
        </svg>
      </a>
    </div>
  </header>
</template>

<script lang="ts" setup>
  import { storeToRefs } from 'pinia';
  import { useAuthStore } from '~/store/auth';

  const router = useRouter();
  const menuOpen = ref(false);

  // Rödaktig meny i development/test. Hämtas i webbläsaren eftersom sidan genereras statiskt.
  const environment = ref<string | null>(null);
  const isNonProduction = computed(() => ['development', 'test'].includes(environment.value ?? ''));
  onMounted(async () => {
    try {
      const response: any = await $fetch('/api/environment');
      environment.value = response.environment;
    } catch {
      environment.value = null;
    }
  });

  const { logUserOut } = useAuthStore();
  const { authenticated } = storeToRefs(useAuthStore()); // make authenticated state reactive

  const logout = () => {
    logUserOut();
    router.push('/login');
  };

  // Close menu on any route change
  router.afterEach(() => {
    menuOpen.value = false;
  });
</script>

<style lang="css">
  .router-link-active{
    color: black !important;
    background-color: #ddd;
  }

  .topnav {
    background-color: #333;
    overflow: hidden;
  }
  .topnav.nonProduction {
    background-color: #8b2323;
  }

  /* Style the links inside the navigation bar */
  .topnav a {
    float: left;
    display: block;
    color: #f2f2f2;
    text-align: center;
    padding: 14px 16px;
    text-decoration: none;
    font-size: 17px;
  }
  .topnav a:hover {
    background-color: #ddd;
    color: black;
  }
  .topnav #toggleLink {
    display: none;
  }
  #burger {
    height: 1em;
    & path {
      fill: white;
    }
  }

  .loginBtn {
    background-color: #04aa6d;
  }

  @media screen and (max-width: 768px) {
    .topnav a:not(:first-child) {display :none;}
    .topnav a#toggleLink {
      float:right;
      display: block;
    }
  }
  @media screen and (max-width: 768px) {
    .topnav.responsive {position: relative}
    .topnav.responsive a#toggleLink {
      position: absolute;
      right: 0;
      top: 0;
    }
    .topnav.responsive a {
      float: none;
      display: block;
      text-align: left;
    }
  }
  .topnav .floatRight {
    float: right;
  }

</style>
