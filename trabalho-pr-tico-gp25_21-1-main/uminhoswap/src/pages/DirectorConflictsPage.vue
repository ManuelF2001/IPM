<template>
  <div class="container">
    <main>
      <h1 class="page-title">Conflitos de Horário</h1>

      <div class="table-container" v-if="processedConflicts.length">
        <table>
          <thead>
          <tr>
            <th>Estudante</th>
            <th>Turnos em Conflito</th>
            <th>Ações</th>
          </tr>
          </thead>
          <tbody>
          <tr v-for="conflict in processedConflicts" :key="conflict.id">
            <td>{{ conflict.studentName }}</td>
            <td>
              <ul>
                <li v-for="shift in conflict.shiftDetails" :key="shift.id">
                  {{ shift.courseName }} - {{ shift.name }} ({{ shift.day }}, {{ shift.from }}h-{{ shift.to }}h)
                </li>
              </ul>
            </td>
            <td>
              <router-link

                  :to="`/state/001/${$route.params.id}/conflitos/${conflict.studentId}`"
                  class="action-btn"
              >
                Resolver Conflito
              </router-link>
            </td>
          </tr>
          </tbody>
        </table>
      </div>
      <p v-else>Nenhum conflito de horário encontrado.</p>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';

const conflicts = ref([]);
const students = ref([]);
const shifts = ref([]);
const courses = ref([]);

onMounted(async () => {
  try {
    const [
      conflictsRes,
      studentsRes,
      shiftsRes,
      coursesRes
    ] = await Promise.all([
      fetch('http://localhost:3000/conflicts'),
      fetch('http://localhost:3000/students'),
      fetch('http://localhost:3000/shifts'),
      fetch('http://localhost:3000/courses')
    ]);

    conflicts.value = await conflictsRes.json();
    students.value = await studentsRes.json();
    shifts.value = await shiftsRes.json();
    courses.value = await coursesRes.json();
  } catch (error) {
    console.error('Error fetching data:', error);
    alert('Erro ao carregar dados');
  }
});

const processedConflicts = computed(() => {
  return conflicts.value.map(conflict => {
    const student = students.value.find(s => s.id.toString() === conflict.studentId.toString());

    const shiftDetails = conflict.ShiftIDs.map(shiftId => {
      const shift = shifts.value.find(s => s.id.toString() === shiftId.toString());
      const course = shift ? courses.value.find(c => c.id.toString() === shift.courseId.toString()) : null;

      return {
        id: shift?.id,
        name: shift?.name || 'Desconhecido',
        day: shift?.day || '—',
        from: shift?.from || '—',
        to: shift?.to || '—',
        courseName: course?.name || '—'
      };
    });

    return {
      ...conflict,
      studentName: student?.name || 'Desconhecido',
      shiftDetails
    };
  });
});
</script>

<style scoped>
.container {
  padding-top: 0.5rem;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-height: 85vh;
}

main {
  width: 100%;
  max-width: 1200px;
}

.page-title {
  margin-top: 0;
  margin-bottom: 0.5rem;
  font-size: 1.8rem;
  text-align: center;
}

.table-container {
  max-height: 75vh;
  overflow-y: auto;
  border: 1px solid #ccc;
  border-radius: 4px;
  background: #f8f8f8;
  margin-top: 0.5rem;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 1rem;
}

th {
  position: sticky;
  top: 0;
  background-color: #f4f4f4;
  font-weight: bold;
}

th, td {
  border: 1px solid #ccc;
  padding: 0.75rem;
  text-align: center;
}

ul {
  list-style-type: none;
  padding: 0;
  margin: 0;
  text-align: left;
}

li {
  margin-bottom: 0.5rem;
}

.action-btn {
  display: inline-block;
  padding: 0.5rem 1rem;
  background-color: #2196F3;
  color: white;
  text-decoration: none;
  border-radius: 4px;
  border: none;
  cursor: pointer;
  text-align: center;
  white-space: nowrap;
}

.action-btn:hover {
  background-color: #0b7dda;
}

p {
  text-align: center;
  font-size: 1.1rem;
  color: #666;
  margin-top: 2rem;
}
</style>