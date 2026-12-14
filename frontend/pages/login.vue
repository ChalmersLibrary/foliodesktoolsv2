<template>
  <div>
    <div class="title">
      <h2>Logga in</h2>
    </div>
    <div class="container form">
      <button @click.prevent="samlLogin" class="button sso-button">Logga in med SSO</button>
      <details class="sso-divider">
        <summary>Lokal inloggning</summary>
        <label for="uname"><b>Användarnamn</b></label>
        <input
          v-model="user.username"
          type="text"
          autocapitalize="none"
          autocomplete="username"
          class="input"
          placeholder="Ange användarnamn"
          name="uname"
          required
        />
  
        <label for="psw"><b>Lösenord</b></label>
        <input
          v-model="user.password"
          type="password"
          class="input"
          placeholder="Ange lösenord"
          name="psw"
          required
          @keyup.enter="login"
        />
  
        <div v-if="errorMessage">{{errorMessage}}</div>
        <button @click.prevent="login" class="button">Logga in</button>
      </details>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { storeToRefs } from 'pinia';
import { useAuthStore } from '~/store/auth';

const { authenticateUser } = useAuthStore(); // use auth store

const { authenticated, errorMessage } = storeToRefs(useAuthStore()); // make authenticated state reactive

const user = ref({
  username: '',
  password: '',
});
const router = useRouter();

const login = async () => {
  await authenticateUser(user.value);
  // redirect to homepage if user is authenticated
  if (authenticated.value) {
    router.push('/');
  }
};

const samlLogin = () => {
  window.location.href = '/api/saml/login'
};
</script>
<style>
.title {
  display: flex;
  justify-content: center;
}
.container {
  padding: 16px;
}
.form {
  border: 3px solid #f1f1f1;
  border-radius: 10px;
  & .input {
    width: 100%;
    padding: 12px 20px;
    margin: 8px 0;
    display: inline-block;
    border: 1px solid #ccc;
    box-sizing: border-box;
  }
  & .button {
    background-color: #04aa6d;
    color: white;
    padding: 14px 20px;
    margin: 8px 0;
    border: none;
    cursor: pointer;
  }

  & .button:hover {
    opacity: 0.8;
  }

  & .sso-divider {
    text-align: center;
    margin: 8px 0;
    color: #888;
  }

  & .sso-button {
    background-color: #1a73e8;
    width: 100%;
  }
  & .cancelbtn {
    width: auto;
    padding: 10px 18px;
    background-color: #f44336;
  }

  & span.psw {
    float: right;
    padding-top: 16px;
  }

  /* Change styles for span and cancel button on extra small screens */
  @media screen and (max-width: 300px) {
    & span.psw {
      display: block;
      float: none;
    }
    & .cancelbtn {
      width: 100%;
    }
  }
}
</style>