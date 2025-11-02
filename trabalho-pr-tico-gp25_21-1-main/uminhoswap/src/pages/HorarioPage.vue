
<template>
  <div>
    <h1> Horário </h1>
    <h2>{{ titulo }}</h2>
    <table>
      <thead>
        <tr>
          <th>Hora</th>
          <th>Segunda</th>
          <th>Terça</th>
          <th>Quarta</th>
          <th>Quinta</th>
          <th>Sexta</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(hora, index) in horas" :key="index">
          <td>{{ hora }}</td>
          <td>{{ getTurno(hora, 'Monday') }}</td>
          <td>{{ getTurno(hora, 'Tuesday') }}</td>
          <td>{{ getTurno(hora, 'Wednesday') }}</td>
          <td>{{ getTurno(hora, 'Thursday') }}</td>
          <td>{{ getTurno(hora, 'Friday') }}</td>
        </tr>
      </tbody>
    </table>
    <button class="redirect-button" @click="redirectToTurnChangeRequest">Request Turn Change</button>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();
const turnosAluno = ref([]);
const titulo = ref('Horário');
const horas = [
  '8:00 - 10:00',
  '10:00 - 12:00',
  '14:00 - 16:00',
  '16:00 - 18:00'
];

const redirectToTurnChangeRequest = () => {
  const id = route.params.id;
  router.push(`/state/000/${id}/turn-change-request`);
};

onMounted(async () => {
  const studentId = route.params.id;
  const resAluno = await fetch(`http://localhost:3000/students/${studentId}`);
  const aluno = await resAluno.json();

  const resTurnos = await fetch('http://localhost:3000/shifts');
  const todosTurnos = await resTurnos.json();

  const resCursos = await fetch('http://localhost:3000/courses');
  const cursos = await resCursos.json();

  turnosAluno.value = todosTurnos
    .filter(t => aluno.enrolled.map(String).includes(String(t.id)))
    .map(t => ({
        ...t,
        nomeCurso: cursos.find(c => String(c.id) === String(t.courseId))?.name || "Desconhecido",
        anoLetivo: cursos.find(c => String(c.id) === String(t.courseId))?.year || 0,
        semestre: cursos.find(c => String(c.id) === String(t.courseId))?.semester || 0
  }));

  const maiorAnoLetivo = Math.max(...turnosAluno.value.map(t => t.anoLetivo));
  const maiorSemestre = Math.max(...turnosAluno.value.map(t => t.semestre));

  titulo.value = `Ano Letivo: ${maiorAnoLetivo}  Semestre: ${maiorSemestre}`;
});

const getTurno = (hora, dia) => {
  const horaMap = {
    '8:00 - 10:00': 8,
    '10:00 - 12:00': 10,
    '14:00 - 16:00': 14,
    '16:00 - 18:00': 16
  };

  const horaInicio = horaMap[hora];
  if (!horaInicio) return '';

  if (!turnosAluno.value || turnosAluno.value.length === 0) {
    return '';
  }

  const turno = turnosAluno.value.find(t => t.day === dia && t.from === horaInicio);
  return turno ? `${turno.nomeCurso} (${turno.name})` : '';
};
</script>

<style scoped>
table {
  width: 65%;
  border-collapse: collapse;
  margin: 0 auto;
  height: auto;
  table-layout: fixed;
}

h1 {
  font-size: 1.5em;
}
h2 {
  font-size: 1.2em;
}
tbody tr {
  height: calc(69vh / 4);
}

th, td {
  border: 1px solid black;
  padding: 4px;
  text-align: center;
}

th {
  background-color: #f0f0f0;
}

.rectangle {
  width: 100%;
  height: 50px;
  background-color: blue;
  margin-bottom: 10px;
}

.redirect-button {
  position: fixed;
  bottom: 20px;
  right: 20px;
  background-color: #AB0D0D99;
  color: white;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.redirect-button:hover {
  background-color: #900d0d;
}
</style>