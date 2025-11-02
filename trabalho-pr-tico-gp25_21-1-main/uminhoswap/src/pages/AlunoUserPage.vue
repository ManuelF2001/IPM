<template>
  <div class="aluno-wrapper">
    <div class="left-panel">
      <img src="/src/image/UM.png" alt="Logo" class="logo" />
    </div>

    <div class="right-panel">
      <div class="aluno-box">
        <h1>Bem-vindo/a, {{ aluno?.name }}!</h1>
        <p><strong>Curso:</strong> Licenciatura em Engenharia Informática</p>
        <p><strong>Unidades Curriculares:</strong></p>
        <ul>
          <li v-for="course in enrolledCourses" :key="course.id">
            {{ course.name }}
          </li>
        </ul>
        <button @click="goToHorario">Ver Horário</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';

const router = useRouter();
const route = useRoute();
const aluno = ref(null);
const allCourses = ref([]);

onMounted(async () => {
  const [alunoRes, coursesRes] = await Promise.all([
    fetch(`http://localhost:3000/students/${route.params.id}`),
    fetch(`http://localhost:3000/courses`)
  ]);
  aluno.value = await alunoRes.json();
  allCourses.value = await coursesRes.json();
});

const enrolledCourses = computed(() => {
  if (!aluno.value || !Array.isArray(aluno.value.enrolled)) return [];
  return allCourses.value.filter(course => aluno.value.enrolled.includes(Number(course.id)));
});

const goToHorario = () => {
  const id = route.params.id;
  router.push(`/state/000/${id}/horario`);
};
</script>

<style scoped>
.aluno-wrapper {
  display: flex;
  height: 90vh;
  width: 100%;
}

.left-panel {
  flex: 1;
  background-color: rgba(130, 0, 0, 0.01);
  color: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.left-panel .logo {
  width: 500px;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  object-fit: contain;
}

.left-panel h1 {
  font-size: 3.6rem;
  margin: 0;
}

.left-panel h2 {
  font-size: 2rem;
  font-style: italic;
  color: black;
  background: white;
  border-radius: 8px;
  padding: 0.5rem 1rem;
  position: absolute;
  top: calc(50% + 20vh);
  transform: translateY(-50%);
}

.right-panel {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #fff;
}

.aluno-box {
  border: 4px solid #e2b6b6;
  padding: 2rem;
  border-radius: 40px;
  box-shadow: 2px 2px 10px #ccc;
  max-width: 500px;
  background: white;
  text-align: center;
}

.aluno-box ul {
  text-align: left;
  list-style-position: inside;
  padding-left: 0;
}

button {
  margin-top: 1.5rem;
  padding: 0.7rem 1.5rem;
  font-size: 1rem;
  border: none;
  border-radius: 6px;
  background-color: #a80d0d;
  color: white;
  cursor: pointer;
}

button:hover {
  background-color: #820000;
}
</style>