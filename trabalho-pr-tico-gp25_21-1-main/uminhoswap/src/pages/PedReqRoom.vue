<template>
  <div class="container">
    <main>
      <h1 class="page-title">Pedidos de Mudança de Sala</h1>

      <div class="table-container" v-if="processedRequests.length">
        <table>
          <thead>
          <tr>
            <th>Professor</th>
            <th>Disciplina</th>
            <th>Turno</th>
            <th>Sala Atual</th>
            <th>Sala Solicitada</th>
            <th>Resposta</th>
            <th>Visto?</th>
            <th>Ações</th>
          </tr>
          </thead>
          <tbody>
          <tr v-for="req in processedRequests" :key="req.id">
            <td>{{ req.teacherName }}</td>
            <td>{{ req.courseName }}</td>
            <td>{{ req.shiftInfo }}</td>
            <td>{{ req.currentRoom }}</td>
            <td>{{ req.requestedRoom || '—' }}</td>
            <td :class="req.response.toLowerCase()">{{ req.response }}</td>
            <td>{{ req.responseSeen }}</td>
            <td>
              <div class="action-buttons">
                <template v-if="req.response === 'Pendente'">
                  <button @click="approveRequest(req)" class="approve-btn">Aprovar</button>
                  <button @click="rejectRequest(req.id)" class="reject-btn">Rejeitar</button>
                </template>
                <button
                    v-if="req.response === 'Aprovado' && req.newClassroomId"
                    @click="executeClassroomChange(req.id, req.shiftId, req.classroomId, req.newClassroomId)"
                    class="manage-btn"
                >
                  Efetuar Troca
                </button>
              </div>
            </td>
          </tr>
          </tbody>
        </table>
      </div>
      <p v-else>Nenhum pedido de mudança de sala encontrado.</p>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const classroomRequests = ref([]);
const teachers = ref([]);
const classrooms = ref([]);
const buildings = ref([]);
const shifts = ref([]);
const courses = ref([]);

onMounted(async () => {
  try {
    const [
      reqRes,
      teachersRes,
      classroomsRes,
      buildingsRes,
      shiftsRes,
      coursesRes
    ] = await Promise.all([
      fetch('http://localhost:3000/classroomRequests'),
      fetch('http://localhost:3000/teachers'),
      fetch('http://localhost:3000/classrooms'),
      fetch('http://localhost:3000/buildings'),
      fetch('http://localhost:3000/shifts'),
      fetch('http://localhost:3000/courses')
    ]);

    classroomRequests.value = await reqRes.json();
    teachers.value = await teachersRes.json();
    classrooms.value = await classroomsRes.json();
    buildings.value = await buildingsRes.json();
    shifts.value = await shiftsRes.json();
    courses.value = await coursesRes.json();
  } catch (error) {
    console.error('Error fetching data:', error);
    alert('Erro ao carregar dados');
  }
});

const processedRequests = computed(() => {
  return classroomRequests.value.map(req => {
    const teacher = teachers.value.find(t => t.id.toString() === req.teacherId.toString());
    const currentClassroom = classrooms.value.find(c => c.id.toString() === req.classroomId.toString());
    const currentBuilding = currentClassroom ? buildings.value.find(b => b.id.toString() === currentClassroom.buildingId.toString()) : null;
    const requestedClassroom = req.newClassroomId ? classrooms.value.find(c => c.id.toString() === req.newClassroomId.toString()) : null;
    const requestedBuilding = requestedClassroom ? buildings.value.find(b => b.id.toString() === requestedClassroom.buildingId.toString()) : null;
    const shift = shifts.value.find(s => s.id.toString() === req.shiftId.toString());
    const course = shift ? courses.value.find(c => c.id.toString() === shift.courseId.toString()) : null;

    return {
      ...req,
      teacherName: teacher?.name || 'Desconhecido',
      teacherId: teacher?.id,
      courseName: course?.name || '—',
      shiftInfo: shift ? `${shift.name} (${shift.day}, ${shift.from}h-${shift.to}h)` : '—',
      currentRoom: currentClassroom ? `${currentClassroom.name} (${currentBuilding?.abbreviation || 'Edifício Desconhecido'})` : '—',
      requestedRoom: requestedClassroom ? `${requestedClassroom.name} (${requestedBuilding?.abbreviation || 'Edifício Desconhecido'})` : '—',
      response: req.response === 'ok' ? 'Aprovado' : req.response === 'rejected' ? 'Rejeitado' : 'Pendente',
      responseSeen: req.responseSeenByTeacher ? 'Sim' : 'Não',
      shiftData: shift
    };
  }).sort((a, b) => parseInt(b.id) - parseInt(a.id));
});

const updateRequest = async (id, response) => {
  try {
    const res = await fetch(`http://localhost:3000/classroomRequests/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ response })
    });

    if (!res.ok) throw new Error('Failed to update request');

    const updated = await res.json();
    const index = classroomRequests.value.findIndex(r => r.id.toString() === id.toString());
    if (index !== -1) classroomRequests.value[index] = updated;
  } catch (err) {
    console.error('Error updating request:', err);
    alert('Erro ao atualizar pedido');
  }
};

const hasSchedulingConflict = (request) => {
  if (!request.newClassroomId || !request.shiftData) return false;

  const { day, from, to } = request.shiftData;
  const newClassroomId = request.newClassroomId;

  // Check for conflicting shifts in the requested classroom
  return shifts.value.some(s =>
      s.classroomId.toString() === newClassroomId.toString() &&
      s.id.toString() !== request.shiftId.toString() && // Exclude current shift
      s.day === day &&
      ((s.from <= from && s.to > from) || // Overlap start time
          (s.from < to && s.to >= to) ||     // Overlap end time
          (s.from >= from && s.to <= to))    // Completely within
  );
};

const approveRequest = async (request) => {
  if (hasSchedulingConflict(request)) {
    alert('Não é possível aprovar: Existe um conflito de horário na sala solicitada!');
    return;
  }

  await updateRequest(request.id, 'ok');
};

const executeClassroomChange = async (requestId, shiftId, oldClassroomId, newClassroomId) => {
  try {
    // Check for conflicts again before executing
    const request = classroomRequests.value.find(r => r.id.toString() === requestId.toString());
    if (hasSchedulingConflict(request)) {
      alert('Não é possível efetuar a troca: Conflito de horário detectado!');
      return;
    }

    // 1. Update the shift's classroom
    const shiftUpdateRes = await fetch(`http://localhost:3000/shifts/${shiftId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ classroomId: newClassroomId })
    });

    if (!shiftUpdateRes.ok) throw new Error('Failed to update shift classroom');

    // 2. Ensure the request remains approved
    await updateRequest(requestId, 'ok'); // Keep the status as "approved"


    const shiftsRes = await fetch('http://localhost:3000/shifts');
    shifts.value = await shiftsRes.json();

    alert('Troca de sala efetuada com sucesso!');
  } catch (error) {
    console.error('Error executing classroom change:', error);
    alert('Erro ao efetuar troca de sala');
  }
};

const rejectRequest = (id) => updateRequest(id, 'rejected');
</script>

<style scoped>
/* Your existing styles remain the same */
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

.manage-btn:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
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

.concluído {
  color: #9C27B0;
  font-weight: bold;
}

p {
  text-align: center;
  font-size: 1.1rem;
  color: #666;
  margin-top: 2rem;
}
</style>