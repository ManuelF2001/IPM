<template>
  <div class="container">
    <main>
      <h1>Mudança de Turno</h1>
      <form @submit.prevent="submitRequest">
        <table>
          <thead>
          <tr>
            <th>Unidade Curricular</th>
            <th>Semestre</th>
            <th>Turno</th>
          </tr>
          </thead>
          <tbody>
          <template v-for="(course, year) in groupedCourses" :key="year">
            <tr class="year-row">
              <td colspan="3">{{ year }} Ano</td>
            </tr>
            <tr v-for="c in course" :key="c.id">
              <td>{{ c.name }}</td>
              <td>{{ c.semester }}º semestre</td>
              <td>
                <select v-model="selectedShifts[c.id]">
                  <option disabled value="">Selecione</option>
                  <option v-for="shift in getShiftsForCourse(c.id)" :key="shift.id" :value="shift.id">
                    {{ shift.name }} - {{ shift.day }} {{ shift.from }}h - {{ shift.to }}h
                  </option>
                </select>
              </td>
            </tr>
          </template>
          </tbody>
        </table>
        <button type="submit">Enviar</button>
      </form>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const studentId = Number(route.params.id);

const aluno = ref(null);
const allCourses = ref([]);
const shifts = ref([]);
const selectedShifts = ref({});

onMounted(async () => {
  const [alunoRes, coursesRes, shiftRes] = await Promise.all([
    fetch(`http://localhost:3000/students/${studentId}`),
    fetch(`http://localhost:3000/courses`),
    fetch('http://localhost:3000/shifts')
  ]);
  aluno.value = await alunoRes.json();
  allCourses.value = await coursesRes.json();
  shifts.value = await shiftRes.json();
});

const enrolledCourses = computed(() => {
  if (!aluno.value || !Array.isArray(aluno.value.enrolled)) return [];
  return allCourses.value.filter(course => aluno.value.enrolled.includes(Number(course.id)));
});

const groupedCourses = computed(() => {
  const groups = {};
  for (const c of enrolledCourses.value) {
    const year = c.year || 1;
    if (!groups[year]) groups[year] = [];
    groups[year].push(c);
  }
  return groups;
});

const getShiftsForCourse = (courseId) => {
  return shifts.value.filter(s => Number(s.courseId) === Number(courseId));
};

const submitRequest = async () => {
  const requests = Object.entries(selectedShifts.value)
      .filter(([_, shiftId]) => shiftId)
      .map(([courseId, shiftId]) => ({
        shiftId: Number(shiftId),
        studentId: studentId,
        response: 'pending',
        alternativeShiftId: Number(shiftId),
        responseSeenByStudent: false
      }));

  try {
    await Promise.all(
        requests.map(req =>
            fetch('http://localhost:3000/shiftRequests', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(req)
            })
        )
    );
    alert('Pedido(s) enviado(s) com sucesso!');
  } catch (err) {
    console.error('Erro ao enviar pedidos:', err);
    alert('Erro ao enviar pedidos.');
  }
};
</script>

<style scoped>
.container {
  padding-top: 1rem;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-height: 85vh;
}

main {
  width: 100%;
  max-width: 900px;
}

h1 {
  font-size: 2rem;
  margin-bottom: 1rem;
  text-align: center;
}

table {
  margin: 0 auto;
  border-collapse: collapse;
  width: 100%;
  background: #f8f8f8;
  font-size: 1rem;
}

th, td {
  border: 1px solid #ccc;
  padding: 0.75rem;
}

td select {
  padding: 0.4rem;
  border-radius: 20px;
  background-color: deeppink;
  color: white;
  border: none;
}

td select:focus {
  outline: none;
}

td option {
  color: black;
}

button {
  margin-top: 2rem;
  padding: 0.7rem 2rem;
  font-size: 1rem;
  background-color: #C15B5B;
  border: none;
  border-radius: 10px;
  color: white;
  cursor: pointer;
  display: block;
  margin-left: auto;
  margin-right: auto;
}

table .year-row td {
  background-color: #ccc;
  font-weight: bold;
  text-align: left;
}
</style>
