<template>
  <div>
    <h1>Mudar Sala do Turno</h1>
    <form @submit.prevent="handleSubmit">
      <!-- Nome do professor -->
      <div>
        <label for="teacherName">Nome do Professor:</label>
        <input type="text" id="teacherName" v-model="teacherName" disabled />
      </div>

      <!-- Seleção de curso -->
      <div>
        <label for="course">Curso:</label>
        <select id="course" v-model="selectedCourseId" @change="resetShift">
          <option value="" disabled>Selecione um curso</option>
          <option v-for="course in courses" :key="course.id" :value="course.id">
            {{ course.name }}
          </option>
        </select>
      </div>

      <!-- Seleção de turno -->
      <div>
        <label for="shift">Turno:</label>
        <select id="shift" v-model="selectedShiftId" :disabled="!selectedCourseId">
          <option value="" disabled>Selecione um turno</option>
          <option v-for="shift in filteredShifts" :key="shift.id" :value="shift.id">
            {{ shift.name }}
          </option>
        </select>
      </div>

      <!-- Nova Sala -->
      <div>
        <label for="newRoom">Nova Sala:</label>
        <select id="newRoom" v-model="newRoomId">
          <option v-for="room in availableRooms" :key="room.id" :value="room.id">
            {{ room.name }}
          </option>
        </select>
      </div>

      <button type="submit">Alterar Sala</button>
    </form>
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

export default {
  setup() {
    const route = useRoute();
    const router = useRouter();

    const teacherId = ref(null);
    const teacherName = ref('');
    const selectedCourseId = ref('');
    const selectedShiftId = ref('');
    const newRoomId = ref('');
    const availableRooms = ref([]);
    const courses = ref([]);
    const shifts = ref([]);

    const filteredShifts = computed(() => {
      return shifts.value.filter(s => s.courseId === Number(selectedCourseId.value));
    });

    const fetchInitialData = async () => {
      try {
        // Professor
        const teacherRes = await fetch(`http://localhost:3000/teachers/${teacherId.value}`);
        teacherName.value = (await teacherRes.json()).name;

        // Cursos
        const courseRes = await fetch('http://localhost:3000/courses');
        courses.value = await courseRes.json();

        // Turnos
        const shiftsRes = await fetch('http://localhost:3000/shifts');
        shifts.value = await shiftsRes.json();

        // Salas
        const roomsRes = await fetch('http://localhost:3000/classrooms');
        availableRooms.value = await roomsRes.json();
      } catch (error) {
        console.error('Erro ao carregar dados:', error);
        alert('Erro ao carregar dados iniciais.');
      }
    };

    const resetShift = () => {
      selectedShiftId.value = '';
    };

    const handleSubmit = () => {
      console.log(`Alterar sala do turno ${selectedShiftId.value} para sala ${newRoomId.value}`);
      // Aqui você pode adicionar uma chamada PATCH ou PUT se necessário
      alert('Sala alterada com sucesso!');
      router.push(`/state/001/${route.params.id}/requests`);
    };

    onMounted(() => {
      teacherId.value = Number(route.params.teacherId);
      fetchInitialData();
    });

    return {
      teacherName,
      selectedCourseId,
      selectedShiftId,
      newRoomId,
      availableRooms,
      courses,
      filteredShifts,
      resetShift,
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
}

button:hover {
  background-color: #900d0d;
}
</style>
