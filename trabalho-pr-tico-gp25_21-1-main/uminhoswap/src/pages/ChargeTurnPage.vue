<template>
  <div>
    <h1>Mudar Turno</h1>
    <form @submit.prevent="handleSubmit">
      <!-- Nome do aluno -->
      <div>
        <label for="studentName">Nome do Aluno:</label>
        <input type="text" id="studentName" v-model="studentName" disabled />
      </div>

      <!-- Nome do curso -->
      <div>
        <label for="courseName">Curso:</label>
        <input type="text" id="courseName" v-model="courseName" disabled />
      </div>

      <!-- Turno atual -->
      <div>
        <label for="shiftSelection1">Turno Atual:</label>
        <select id="shiftSelection1" v-model="originalShift">
          <option v-for="shift in enrolledShifts" :key="shift.id" :value="shift.id">
            {{ formatShift(shift) }}
          </option>
        </select>
      </div>

      <!-- Novo turno -->
      <div>
        <label for="shiftSelection2">Escolher Novo Turno:</label>
        <select id="shiftSelection2" v-model="newShift">
          <option value="" disabled>Selecione um turno</option>
          <option v-for="shift in availableShifts" :key="shift.id" :value="shift.id">
            {{ formatShift(shift) }} - Vagas: {{ calculateAvailableSlots(shift) }}
          </option>
        </select>
      </div>

      <!-- Botão para submeter a alteração -->
      <button type="submit" :disabled="!newShift">Alterar Turno</button>

      <div v-if="errorMessage" class="error-message">
        {{ errorMessage }}
      </div>
    </form>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';

export default {
  setup() {
    const route = useRoute();
    const router = useRouter();
    const studentId = ref(null);
    const courseId = ref(null);
    const studentName = ref('');
    const courseName = ref('');
    const originalShift = ref(null);
    const newShift = ref(null);
    const errorMessage = ref('');
    const hasSpecialStatus = ref(false);

    const enrolledShifts = ref([]);
    const availableShifts = ref([]);
    const allShifts = ref([]);
    const classrooms = ref([]);

    const fetchData = async (studentId, courseId) => {
      try {
        // Buscar dados do aluno
        const studentRes = await fetch(`http://localhost:3000/students/${studentId}`);
        const student = await studentRes.json();
        studentName.value = student ? student.name : '';
        hasSpecialStatus.value = student?.specialStatus || false;
        const enrolledShiftIds = student.enrolled.map(id => Number(id));

        // Buscar dados do curso
        const courseRes = await fetch(`http://localhost:3000/courses/${courseId}`);
        const course = await courseRes.json();
        courseName.value = course ? course.name : '';

        // Buscar turnos do curso
        const shiftsRes = await fetch(`http://localhost:3000/shifts?courseId=${Number(courseId)}`);
        if (!shiftsRes.ok) throw new Error(`Erro ao buscar turnos: ${shiftsRes.statusText}`);
        allShifts.value = await shiftsRes.json();

        // Buscar salas de aula
        const classroomsRes = await fetch('http://localhost:3000/classrooms');
        if (!classroomsRes.ok) throw new Error(`Erro ao buscar salas: ${classroomsRes.statusText}`);
        classrooms.value = await classroomsRes.json();

        // Filtrar turnos
        enrolledShifts.value = allShifts.value.filter(shift =>
            enrolledShiftIds.includes(Number(shift.id))
        );

        availableShifts.value = allShifts.value.filter(shift =>
            !enrolledShiftIds.includes(Number(shift.id))
        );

        if (enrolledShifts.value.length > 0) {
          originalShift.value = enrolledShifts.value[0].id;
        }

      } catch (error) {
        console.error('Erro ao buscar dados:', error);
        errorMessage.value = 'Ocorreu um erro ao carregar os dados.';
      }
    };

    const formatShift = (shift) => {
      if (!shift) return '—';
      return `${shift.name} (${shift.day}, ${shift.from}h-${shift.to}h)`;
    };

    const calculateAvailableSlots = (shift) => {
      const classroom = classrooms.value.find(c => c.id === shift.classroomId);
      if (!classroom) return '?';
      return classroom.capacity - shift.totalStudentsRegistered;
    };

    const checkShiftAvailability = async (shiftId) => {
      try {
        const shiftRes = await fetch(`http://localhost:3000/shifts/${shiftId}`);
        const shift = await shiftRes.json();

        if (!shift) {
          errorMessage.value = 'Turno não encontrado';
          return false;
        }

        const classroom = classrooms.value.find(c => c.id === shift.classroomId);
        if (!classroom) {
          errorMessage.value = 'Sala não encontrada para este turno';
          return false;
        }

        if (shift.totalStudentsRegistered >= classroom.capacity) {
          errorMessage.value = 'Não há vagas disponíveis neste turno';
          return false;
        }

        return true;
      } catch (error) {
        console.error('Erro ao verificar disponibilidade:', error);
        errorMessage.value = 'Erro ao verificar disponibilidade do turno';
        return false;
      }
    };

    const updateShiftCount = async (shiftId, increment) => {
      try {
        const shiftRes = await fetch(`http://localhost:3000/shifts/${shiftId}`);
        const shift = await shiftRes.json();

        const newCount = increment
            ? shift.totalStudentsRegistered + 1
            : Math.max(0, shift.totalStudentsRegistered - 1);

        const updateRes = await fetch(`http://localhost:3000/shifts/${shiftId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            totalStudentsRegistered: newCount
          })
        });

        return updateRes.ok;
      } catch (error) {
        console.error('Erro ao atualizar contagem do turno:', error);
        return false;
      }
    };

    const handleSubmit = async () => {
      errorMessage.value = '';

      if (!originalShift.value || !newShift.value) {
        errorMessage.value = 'Por favor, selecione os turnos para troca.';
        return;
      }

      try {

        if (!hasSpecialStatus.value) {
          const isAvailable = await checkShiftAvailability(newShift.value);
          if (!isAvailable) return;
        }

        // 1. Buscar os dados atuais do aluno
        const studentRes = await fetch(`http://localhost:3000/students/${studentId.value}`);
        const student = await studentRes.json();

        // 2. Atualizar a lista de turnos matriculados
        const updatedEnrolled = student.enrolled
            .filter(id => Number(id) !== Number(originalShift.value)) // Remove o turno antigo
            .concat(Number(newShift.value)); // Adiciona o novo turno

        // 3. Atualizar contagens de alunos nos turnos
        const updateOldShift = await updateShiftCount(originalShift.value, false);
        const updateNewShift = await updateShiftCount(newShift.value, true);

        if (!updateOldShift || !updateNewShift) {
          throw new Error('Falha ao atualizar contagem de alunos nos turnos');
        }

        // 4. Atualizar o aluno no servidor
        const updateRes = await fetch(`http://localhost:3000/students/${studentId.value}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            enrolled: updatedEnrolled
          })
        });

        if (!updateRes.ok) throw new Error('Falha ao atualizar os turnos do aluno');

        alert('Turno alterado com sucesso!');
        router.push(`/state/001/${route.params.id}/turn-change-request-list`);

      } catch (error) {
        console.error('Erro ao alterar turno:', error);
        errorMessage.value = error.message || 'Ocorreu um erro ao alterar o turno.';
      }
    };

    onMounted(() => {
      studentId.value = Number(route.params.studentId);
      courseId.value = Number(route.params.courseId);
      fetchData(studentId.value, courseId.value);
    });

    return {
      studentName,
      courseName,
      originalShift,
      newShift,
      enrolledShifts,
      availableShifts,
      errorMessage,
      formatShift,
      calculateAvailableSlots,
      handleSubmit
    };
  }
};
</script>

<style scoped>

form {
  max-width: 400px;
  margin: auto;
  padding: 20px;
  border-radius: 10px;
  background-color: #f4f4f4;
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
  margin-top: 0.5rem;
  border: 1px solid #ccc;
  border-radius: 5px;
}

button {
  background-color: #AB0D0D99;
  color: white;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  width: 100%;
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
</style>