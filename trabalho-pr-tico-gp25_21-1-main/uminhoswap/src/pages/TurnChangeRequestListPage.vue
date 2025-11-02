<template>
  <div class="container">
    <main>
      <h1 class="page-title">Pedidos de Mudança de Turno</h1>

      <div class="table-container" v-if="pendingTurnChangeRequests.length">
        <table>
          <thead>
          <tr>
            <th>Nome do Aluno</th>
            <th>Estatuto</th>
            <th>Disciplina</th>
            <th>Turno Atual</th>
            <th>Ocupação Atual</th>
            <th>Turno Solicitado</th>
            <th>Ocupação Solicitada</th>
            <th>Ação</th>
          </tr>
          </thead>
          <tbody>
          <tr v-for="request in pendingTurnChangeRequests" :key="request.id">
            <td>{{ request.studentName }}</td>
            <td>{{ request.specialStatus ? 'Especial' : 'Normal' }}</td>
            <td>{{ request.courseName }}</td>
            <td>{{ request.currentShift }}</td>
            <td>{{ request.currentOccupation }}</td>
            <td>{{ request.requestedShift }}</td>
            <td>{{ request.requestedOccupation }}</td>
            <td>
              <router-link
                  :to="`/state/001/${$route.params.id}/turn-change-request-list/charge-turn/${request.studentId}+${request.courseId}`"
                  class="action-btn"
              >
                Efetuar Troca
              </router-link>
            </td>
          </tr>
          </tbody>
        </table>
      </div>
      <p v-else>Sem pedidos de mudança pendentes no momento.</p>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const turnChangeRequests = ref([]);
const classrooms = ref([]);

const pendingTurnChangeRequests = computed(() => {
  return turnChangeRequests.value.filter(request =>
      !request.status || request.status.toLowerCase() === 'pending'
  );
});

const fetchData = async () => {
  try {
    const [requestsRes, studentsRes, shiftsRes, coursesRes, classroomsRes] = await Promise.all([
      fetch('http://localhost:3000/shiftRequests'),
      fetch('http://localhost:3000/students'),
      fetch('http://localhost:3000/shifts'),
      fetch('http://localhost:3000/courses'),
      fetch('http://localhost:3000/classrooms')
    ]);

    const [requests, students, shifts, courses, classroomsData] = await Promise.all([
      requestsRes.json(),
      studentsRes.json(),
      shiftsRes.json(),
      coursesRes.json(),
      classroomsRes.json()
    ]);

    classrooms.value = classroomsData;

    turnChangeRequests.value = requests.map(request => {
      const student = students.find(s => s.id.toString() === request.studentId.toString());
      const currentShift = shifts.find(sh => sh.id.toString() === request.shiftId.toString());
      const requestedShift = shifts.find(sh => sh.id.toString() === request.alternativeShiftId.toString());
      const course = currentShift ? courses.find(c => c.id.toString() === currentShift.courseId.toString()) : null;

      // Get classroom info
      const currentClassroom = currentShift ? classrooms.value.find(c => c.id.toString() === currentShift.classroomId.toString()) : null;
      const requestedClassroom = requestedShift ? classrooms.value.find(c => c.id.toString() === requestedShift.classroomId.toString()) : null;

      return {
        id: request.id,
        studentName: student?.name || 'Desconhecido',
        studentId: student?.id,
        specialStatus: student?.specialStatus || false,
        courseName: course?.name || 'Desconhecida',
        courseId: course?.id,
        currentShift: currentShift ? formatShift(currentShift) : '—',
        currentOccupation: currentShift && currentClassroom
            ? `${currentShift.totalStudentsRegistered}/${currentClassroom.capacity}`
            : '—',
        requestedShift: requestedShift ? formatShift(requestedShift) : '—',
        requestedOccupation: requestedShift && requestedClassroom
            ? `${requestedShift.totalStudentsRegistered}/${requestedClassroom.capacity}`
            : '—',
        status: request.response ? request.response.toLowerCase() : 'pending'
      };
    });
  } catch (error) {
    console.error('Erro ao buscar pedidos de mudança:', error);
    alert('Erro ao carregar dados.');
  }
};

const formatShift = (shift) => {
  if (!shift) return '—';
  return `${shift.name} (${shift.day}, ${shift.from}h-${shift.to}h)`;
};

onMounted(fetchData);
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
}
</style>