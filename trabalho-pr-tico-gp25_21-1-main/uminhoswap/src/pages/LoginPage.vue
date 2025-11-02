<template>
  <div class="login-wrapper">
    <div class="left-panel">
      <img src="/src/image/UM.png" alt="Logo" class="logo" />
    </div>

    <div class="right-panel">
      <form class="login-box" @submit.prevent="handleLogin">
        <div class="form-group">
          <label for="email">Username:</label>
          <input v-model="email" type="email" id="email" required autocomplete="email">
        </div>

        <div class="form-group">
          <label for="password">Password:</label>
          <input v-model="password" type="password" id="password" required autocomplete="current-password">
        </div>

        <button type="submit" class="login-button">Login</button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const email = ref('');
const password = ref('');
const router = useRouter();

const handleLogin = async () => {
  try {
    const [studentsRes, teachersRes, directorsRes] = await Promise.all([
      fetch('http://localhost:3000/students'),
      fetch('http://localhost:3000/teachers'),
      fetch('http://localhost:3000/directors')
    ]);

    const students = await studentsRes.json();
    const teachers = await teachersRes.json();
    const directors = await directorsRes.json();

    const director = directors.find(user => user.email === email.value && user.password === password.value);
    const teacher = teachers.find(user => user.email === email.value && user.password === password.value);
    const student = students.find(user => user.email === email.value && user.password === password.value);

    if (director) {
      router.push(`/state/001/${director.id}`);
    } else if (teacher) {
      router.push(`/state/002/${teacher.id}`);
    } else if (student) {
      router.push(`/state/000/${student.id}`);
    } else {
      alert('Usuário não reconhecido.');
    }
  } catch (err) {
    console.error('Erro ao autenticar:', err);
    alert('Erro ao conectar com o servidor.');
  }
};
</script>

<style scoped>
.login-wrapper {
  display: flex;
  height: 90vh;
  background: #fff;
  margin: 0;
  padding: 0;
}

.left-panel {
  flex: 1;
  background-color: #fff;
  color: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}

.left-panel .logo {
  width: 500px;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  object-fit: contain;
}

.left-panel h2 {
  font-size: 2rem;
  font-style: italic;
  color: black;
  background: white;
  border-radius: 8px;
  padding: 0.5rem 1rem;
  position: absolute;
  top: calc(50% + 20vh); /* Half of logo height + desired spacing */
  transform: translateY(-50%);
}

.right-panel {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #fff;
}

.login-box {
  border: 4px solid #e2b6b6;
  padding: 2rem;
  border-radius: 60px;
  box-shadow: 2px 2px 10px #ccc;
  width: 100%;
  max-width: 50vh;
  margin: auto;
}

.form-group {
  margin-bottom: 1.5rem;
}

label {
  font-weight: bold;
  font-size: 1.2rem;
}

input[type="text"],
input[type="email"],
input[type="password"] {
  width: 100%;
  padding: 0.5rem;
  font-size: 1rem;
  background: #ddd;
  border: none;
  border-radius: 4px;
  color: black;
}

.login-button {
  background-color: #a80d0d;
  color: white;
  padding: 0.7rem 1.5rem;
  border: none;
  border-radius: 6px;
  font-size: 1rem;
  cursor: pointer;
  float: right;
}
</style>