<template>
  <div class="container">
    <div class="schedule-section">
      <h1>Horário</h1>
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
    </div>

    <div class="turn-change-section">
      <h1>Associar Turno</h1>
      <form @submit.prevent="handleSubmit">
        <div>
          <label for="studentName">Nome do Aluno:</label>
          <input type="text" id="studentName" :value="studentName" disabled />
        </div>

        <div>
          <label for="courseName">Unidade Curricular:</label>
          <select id="courseName" v-model="selectedCourseId">
            <option disabled value="">Selecione um curso</option>
            <option v-for="course in availableCourses" :key="course.id" :value="course.id">
              {{ course.name }}
            </option>
          </select>
        </div>

        <div v-if="selectedCourseId">
          <label for="newShift">Escolher Turno:</label>
          <select id="newShift" v-model="newShiftId">
            <option disabled value="">Selecione um turno</option>
            <option
                v-for="shift in availableShiftsForCourse"
                :key="shift.id"
                :value="shift.id"
            >
              {{ formatShift(shift) }} - Vagas: {{ calculateAvailableSlots(shift) }}
            </option>
          </select>
        </div>

        <button type="submit" :disabled="!newShiftId">Associar Turno</button>

        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

// Student data
const studentId = Number(route.params.id);
const studentName = ref('');
const hasSpecialStatus = ref(false);
const enrolledCourses = ref([]);
const enrolledShifts = ref([]);
const allShifts = ref([]);
const allCourses = ref([]);
const classrooms = ref([]);

// Schedule data
const turnosAluno = ref([]);
const titulo = ref('Horário');
const horas = [
  '8:00 - 10:00',
  '10:00 - 12:00',
  '14:00 - 16:00',
  '16:00 - 18:00'
];


const selectedCourseId = ref(null);
const newShiftId = ref(null);
const errorMessage = ref('');


onMounted(async () => {
  try {
    const [
      studentRes,
      shiftsRes,
      coursesRes,
      classroomsRes
    ] = await Promise.all([
      fetch(`http://localhost:3000/students/${studentId}`),
      fetch('http://localhost:3000/shifts'),
      fetch('http://localhost:3000/courses'),
      fetch('http://localhost:3000/classrooms')
    ]);

    const student = await studentRes.json();
    studentName.value = student.name;
    hasSpecialStatus.value = student.specialStatus || false;

    allShifts.value = await shiftsRes.json();
    allCourses.value = await coursesRes.json();
    classrooms.value = await classroomsRes.json();

    // Get enrolled shifts
    const enrolledShiftIds = student.enrolled.map(id => Number(id));
    enrolledShifts.value = allShifts.value.filter(shift =>
        enrolledShiftIds.includes(Number(shift.id))
    );

    // Get enrolled courses
    const enrolledCourseIds = [...new Set(enrolledShifts.value.map(shift => shift.courseId))];
    enrolledCourses.value = allCourses.value.filter(course =>
        enrolledCourseIds.includes(Number(course.id))
    );

    // Initialize schedule view
    turnosAluno.value = enrolledShifts.value.map(shift => {
      const course = allCourses.value.find(c => Number(c.id) === Number(shift.courseId));
      return {
        ...shift,
        nomeCurso: course?.name || "Desconhecido",
        anoLetivo: course?.year || 0,
        semestre: course?.semester || 0
      };
    });

    const maiorAnoLetivo = Math.max(...turnosAluno.value.map(t => t.anoLetivo));
    const maiorSemestre = Math.max(...turnosAluno.value.map(t => t.semestre));
    titulo.value = `Ano Letivo: ${maiorAnoLetivo}  Semestre: ${maiorSemestre}`;

  } catch (error) {
    console.error('Error loading data:', error);
    errorMessage.value = 'Erro ao carregar dados do aluno';
  }
});


const availableCourses = computed(() => {
  // Combina os cursos matriculados com os cursos disponíveis
  return allCourses.value.map(course => ({
    ...course,
    isEnrolled: enrolledCourses.value.some(enrolled => enrolled.id === course.id)
  }));
});

const availableShiftsForCourse = computed(() => {
  if (!selectedCourseId.value) return [];
  return allShifts.value.filter(shift =>
      Number(shift.courseId) === Number(selectedCourseId.value)
  );
});

// Schedule methods
const getTurno = (hora, dia) => {
  const horaMap = {
    '8:00 - 10:00': 8,
    '10:00 - 12:00': 10,
    '14:00 - 16:00': 14,
    '16:00 - 18:00': 16
  };

  const horaInicio = horaMap[hora];
  if (!horaInicio) return '';

  const turno = turnosAluno.value.find(t => t.day === dia && t.from === horaInicio);
  return turno ? `${turno.nomeCurso} (${turno.name})` : '';
};

// Associate shift methods
const formatShift = (shift) => {
  if (!shift) return '—';
  return `${shift.name} (${shift.day}, ${shift.from}h-${shift.to}h)`;
};

const calculateAvailableSlots = (shift) => {
  const classroom = classrooms.value.find(c => c.id === shift.classroomId);
  if (!classroom) return '?';
  return classroom.capacity - shift.totalStudentsRegistered;
};

const hasConflict = (shift) => {
  // Check if student already has a shift at this time
  return enrolledShifts.value.some(enrolledShift =>
      enrolledShift.day === shift.day &&
      enrolledShift.from === shift.from
  );
};

const handleSubmit = async () => {
  errorMessage.value = '';

  if (!newShiftId.value) {
    errorMessage.value = 'Por favor, selecione um turno.';
    return;
  }

  try {
    // Check if new shift has capacity
    if (!hasSpecialStatus.value) {
      const newShift = availableShiftsForCourse.value.find(s => s.id === newShiftId.value);
      const classroom = classrooms.value.find(c => c.id === newShift.classroomId);

      if (newShift.totalStudentsRegistered >= classroom.capacity) {
        errorMessage.value = 'Não há vagas disponíveis neste turno';
        return;
      }
    }

    // Update student's enrolled shifts
    const studentRes = await fetch(`http://localhost:3000/students/${studentId}`);
    const student = await studentRes.json();

    const updatedEnrolled = [...student.enrolled, Number(newShiftId.value)];

    // Update shift count
    await Promise.all([
      fetch(`http://localhost:3000/shifts/${newShiftId.value}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          totalStudentsRegistered:
              allShifts.value.find(s => s.id === newShiftId.value).totalStudentsRegistered + 1
        })
      }),
      fetch(`http://localhost:3000/students/${studentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enrolled: updatedEnrolled })
      })
    ]);

    alert('Turno associado com sucesso!');
    router.go(0);

  } catch (error) {
    console.error('Error associating shift:', error);
    errorMessage.value = 'Ocorreu um erro ao associar o turno.';
  }
};
</script>

<style scoped>
.container {
  display: flex;
  padding: 1rem;
  gap: 2rem;
  min-height: 85vh;
}

.schedule-section {
  flex: 1;
  max-width: 60%;
}

.turn-change-section {
  flex: 1;
  max-width: 40%;
}

h1 {
  font-size: 1.5rem;
  margin-bottom: 0.5rem;
  text-align: center;
}

h2 {
  font-size: 1.2rem;
  text-align: center;
  margin-bottom: 1rem;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 1rem;
}

th, td {
  border: 1px solid #ccc;
  padding: 0.5rem;
  text-align: center;
}

th {
  background-color: #f4f4f4;
  font-weight: bold;
}

form {
  padding: 1rem;
  border-radius: 5px;
  background-color: #f8f8f8;
}

div {
  margin-bottom: 1rem;
}

label {
  display: block;
  margin-bottom: 0.5rem;
}

input, select {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ccc;
  border-radius: 4px;
}

button {
  width: 100%;
  padding: 0.7rem;
  background-color: #AB0D0D99;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1rem;
}

button:hover {
  background-color: #900d0d;
}

button:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}

.error-message {
  color: #f44336;
  margin-top: 1rem;
  text-align: center;
}


@media (max-width: 1200px) {
  .container {
    flex-direction: column;
  }

  .schedule-section,
  .turn-change-section {
    max-width: 100%;
  }
}
</style>