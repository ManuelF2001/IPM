<template>
  <div class="container">
    <main>
      <h1>Estado dos Pedidos</h1>
      <table v-if="requests.length">
        <thead>
        <tr>
          <th>Unidade Curricular</th>
          <th>Turno Atual</th>
          <th>Resposta</th>
          <th>Alternativa</th>
          <th>Professor</th>
          <th>Sala (Edifício)</th>
          <th>Visto?</th>
          <th>Ações</th>
        </tr>
        </thead>
        <tbody>
        <tr v-for="req in requests" :key="req.id">
          <td>{{ req.course }}</td>
          <td>{{ req.from }}</td>
          <td>{{ req.response }}</td>
          <td>{{ req.to || '—' }}</td>
          <td>{{ req.teacher || '—' }}</td>
          <td>{{ req.room || '—' }}</td>
          <td>{{ req.responseSeenByStudent ? 'Sim' : 'Não' }}</td>
          <td>
            <button v-if="!req.responseSeenByStudent" @click="markAsSeen(req.id)">Marcar como visto</button>
          </td>
        </tr>
        </tbody>
      </table>
      <p v-else>Sem pedidos submetidos ainda.</p>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const studentId = Number(route.params.id);

const requestsRaw = ref([]);
const shifts = ref([]);
const courses = ref([]);
const teachers = ref([]);
const classrooms = ref([]);
const buildings = ref([]);

onMounted(async () => {
  const [reqRes, shiftRes, courseRes, teacherRes, classroomRes, buildingRes] = await Promise.all([
    fetch('http://localhost:3000/shiftRequests'),
    fetch('http://localhost:3000/shifts'),
    fetch('http://localhost:3000/courses'),
    fetch('http://localhost:3000/teachers'),
    fetch('http://localhost:3000/classrooms'),
    fetch('http://localhost:3000/buildings')
  ]);
  requestsRaw.value = await reqRes.json();
  shifts.value = await shiftRes.json();
  courses.value = await courseRes.json();
  teachers.value = await teacherRes.json();
  classrooms.value = await classroomRes.json();
  buildings.value = await buildingRes.json();
});

const markAsSeen = async (id) => {
  try {
    const res = await fetch(`http://localhost:3000/shiftRequests/${id}`, {
      method: 'PATCH',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ responseSeenByStudent: true })
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText);
    }

    const updated = await res.json();
    const idx = requestsRaw.value.findIndex(r => r.id === id);
    if (idx !== -1) requestsRaw.value[idx] = updated;
  } catch (err) {
    console.error('Erro ao atualizar pedido:', err);
    alert('Erro ao atualizar pedido.');
  }
};


const requests = computed(() => {
  return requestsRaw.value
      .filter(r => r.studentId === studentId)
      .map(r => {
        const fromShift = shifts.value.find(s => Number(s.id) === Number(r.shiftId));
        const toShift = shifts.value.find(s => Number(s.id) === Number(r.alternativeShiftId));
        const course = fromShift ? courses.value.find(c => Number(c.id) === Number(fromShift.courseId)) : null;
        const teacher = fromShift ? teachers.value.find(t => Number(t.id) === Number(fromShift.teacherId)) : null;
        const room = fromShift ? classrooms.value.find(c => Number(c.id) === Number(fromShift.classroomId)) : null;
        const building = room ? buildings.value.find(b => Number(b.id) === Number(room.buildingId)) : null;

        return {
          ...r,
          course: course?.name || 'UC Desconhecida',
          from: fromShift ? `${fromShift.name} (${fromShift.day}, ${fromShift.from}h às ${fromShift.to}h)` : '—',
          to: toShift ? `${toShift.name} (${toShift.day}, ${toShift.from}h às ${toShift.to}h)` : null,
          teacher: teacher?.name,
          room: room ? `${room.name} (${building?.abbreviation || 'Edifício Desconhecido'})` : '—'
        };
      });
});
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
  max-width: 1000px;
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
  text-align: center;
}

th {
  background-color: #f4f4f4;
  font-weight: bold;
}

button {
  background-color: #C15B5B;
  color: white;
  border: none;
  padding: 0.3rem 0.7rem;
  border-radius: 5px;
  cursor: pointer;
}

button:hover {
  background-color: #a94444;
}
</style>