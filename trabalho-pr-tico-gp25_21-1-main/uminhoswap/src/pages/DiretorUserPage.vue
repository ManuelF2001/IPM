<template>
  <div class="container">
    <main>
      <h1>Notificações</h1>
      <div class="table-container" v-if="allRequests.length">
        <table>
          <thead>
          <tr>
            <th>Tipo</th>
            <th>De</th>
            <th>Unidade Curricular</th>
            <th>Turno Atual</th>
            <th>Resposta</th>
            <th>Alternativa</th>
            <th>Estatuto Especial</th>
            <th>Sala (Edifício)</th>
            <th>Visto?</th>
            <th>Ações</th>
          </tr>
          </thead>
          <tbody>
          <tr v-for="req in allRequests" :key="req.id">
            <td>{{ req.type === 'shift' ? 'Mudança de Turno' : 'Mudança de Sala' }}</td>
            <td>{{ req.requester }}</td>
            <td>{{ req.course }}</td>
            <td>{{ req.from }}</td>
            <td :class="req.response.toLowerCase()">{{ req.response }}</td>
            <td>{{ req.to || '—' }}</td>
            <td>{{ req.specialStatus }}</td>
            <td>{{ req.room || '—' }}</td>
            <td>{{ req.responseSeen }}</td>
            <td>
              <div class="action-buttons">
                <router-link
                    :to="req.type === 'shift'
                      ? `/state/001/${$route.params.id}/turn-change-request-list`
                      : `/state/001/${$route.params.id}/requests`"
                    class="manage-btn"
                >
                  Gerir
                </router-link>
              </div>
            </td>
          </tr>
          </tbody>
        </table>
      </div>
      <p v-else>Sem notificações no momento.</p>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const shiftRequests = ref([]);
const classroomRequests = ref([]);
const students = ref([]);
const teachers = ref([]);
const shifts = ref([]);
const classrooms = ref([]);
const courses = ref([]);
const buildings = ref([]);

onMounted(async () => {
  try {
    const [
      shiftReqRes,
      classroomReqRes,
      studentsRes,
      teachersRes,
      shiftsRes,
      classroomsRes,
      coursesRes,
      buildingsRes
    ] = await Promise.all([
      fetch('http://localhost:3000/shiftRequests'),
      fetch('http://localhost:3000/classroomRequests'),
      fetch('http://localhost:3000/students'),
      fetch('http://localhost:3000/teachers'),
      fetch('http://localhost:3000/shifts'),
      fetch('http://localhost:3000/classrooms'),
      fetch('http://localhost:3000/courses'),
      fetch('http://localhost:3000/buildings')
    ]);

    shiftRequests.value = await shiftReqRes.json();
    classroomRequests.value = await classroomReqRes.json();
    students.value = await studentsRes.json();
    teachers.value = await teachersRes.json();
    shifts.value = await shiftsRes.json();
    classrooms.value = await classroomsRes.json();
    courses.value = await coursesRes.json();
    buildings.value = await buildingsRes.json();
  } catch (error) {
    console.error('Error fetching data:', error);
    alert('Erro ao carregar dados');
  }
});

const allRequests = computed(() => {
  // Process shift requests
  const processedShiftRequests = shiftRequests.value.map(req => {
    const fromShift = shifts.value.find(s => s.id.toString() === req.shiftId.toString());
    const toShift = req.alternativeShiftId ? shifts.value.find(s => s.id.toString() === req.alternativeShiftId.toString()) : null;
    const course = fromShift ? courses.value.find(c => c.id.toString() === fromShift.courseId.toString()) : null;
    const student = students.value.find(s => s.id.toString() === req.studentId.toString());
    const teacher = fromShift ? teachers.value.find(t => t.id.toString() === fromShift.teacherId.toString()) : null;
    const room = fromShift ? classrooms.value.find(c => c.id.toString() === fromShift.classroomId.toString()) : null;
    const building = room ? buildings.value.find(b => b.id.toString() === room.buildingId.toString()) : null;

    return {
      ...req,
      type: 'shift',
      requester: student ? `Estudante ${student.name}` : 'Desconhecido',
      course: course?.name || 'UC Desconhecida',
      from: fromShift ? `${fromShift.name} (${fromShift.day}, ${fromShift.from}h às ${fromShift.to}h)` : '—',
      to: toShift ? `${toShift.name} (${toShift.day}, ${toShift.from}h às ${toShift.to}h)` : null,
      specialStatus: student?.specialStatus ? 'Tem' : 'Não tem',
      teacher: teacher?.name,
      room: room ? `${room.name} (${building?.abbreviation || 'Edifício Desconhecido'})` : '—',
      response: req.response === 'ok' ? 'Aprovado' : req.response === 'rejected' ? 'Rejeitado' : 'Pendente',
      responseSeen: req.responseSeenByStudent ? 'Sim' : 'Não'
    };
  });

  // Process classroom requests
  const processedClassroomRequests = classroomRequests.value.map(req => {
    const teacher = teachers.value.find(t => t.id.toString() === req.teacherId.toString());
    const classroom = classrooms.value.find(c => c.id.toString() === req.classroomId.toString());
    const building = classroom ? buildings.value.find(b => b.id.toString() === classroom.buildingId.toString()) : null;

    return {
      ...req,
      type: 'classroom',
      requester: teacher ? `Professor ${teacher.name}` : 'Desconhecido',
      course: '—',
      from: '—',
      to: '—',
      specialStatus: '—',
      teacher: teacher?.name || '—',
      room: classroom ? `${classroom.name} (${building?.abbreviation || 'Edifício Desconhecido'})` : '—',
      response: req.response === 'ok' ? 'Aprovado' : req.response === 'rejected' ? 'Rejeitado' : 'Pendente',
      responseSeen: req.responseSeenByTeacher ? 'Sim' : 'Não'
    };
  });

  // Combine and sort by ID
  return [...processedShiftRequests, ...processedClassroomRequests]
      .sort((a, b) => parseInt(b.id) - parseInt(a.id));
});

const updateRequest = async (id, type, response) => {
  const endpoint = type === 'shift'
      ? `http://localhost:3000/shiftRequests/${id}`
      : `http://localhost:3000/classroomRequests/${id}`;

  try {
    const res = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ response })
    });

    if (!res.ok) throw new Error('Failed to update request');

    const updated = await res.json();

    // Update local state
    if (type === 'shift') {
      const index = shiftRequests.value.findIndex(r => r.id.toString() === id.toString());
      if (index !== -1) shiftRequests.value[index] = updated;
    } else {
      const index = classroomRequests.value.findIndex(r => r.id.toString() === id.toString());
      if (index !== -1) classroomRequests.value[index] = updated;
    }
  } catch (err) {
    console.error('Error updating request:', err);
    alert('Erro ao atualizar pedido');
  }
};

const approveRequest = (id, type) => updateRequest(id, type, 'ok');
const rejectRequest = (id, type) => updateRequest(id, type, 'rejected');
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
  max-width: 1200px;
}

h1 {
  font-size: 2rem;
  margin-bottom: 1rem;
  text-align: center;
}

.table-container {
  max-height: 70vh;
  overflow-y: auto;
  border: 1px solid #ccc;
  border-radius: 4px;
  background: #f8f8f8;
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

.action-buttons {
  display: flex;
  gap: 0.5rem;
  justify-content: center;
  flex-wrap: wrap;
}

button, .manage-btn {
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  text-decoration: none;
  display: inline-block;
  text-align: center;
  white-space: nowrap;
}

.approve-btn {
  background-color: #4CAF50;
  color: white;
}

.approve-btn:hover {
  background-color: #3e8e41;
}

.reject-btn {
  background-color: #f44336;
  color: white;
}

.reject-btn:hover {
  background-color: #d32f2f;
}

.manage-btn {
  background-color: #2196F3;
  color: white;
}

.manage-btn:hover {
  background-color: #0b7dda;
}

.pendente {
  color: #FFC107;
  font-weight: bold;
}

.aprovado {
  color: #4CAF50;
  font-weight: bold;
}

.rejeitado {
  color: #f44336;
  font-weight: bold;
}

.response-status {
  font-weight: bold;
}

p {
  text-align: center;
  font-size: 1.1rem;
  color: #666;
  margin-top: 2rem;
}
</style>