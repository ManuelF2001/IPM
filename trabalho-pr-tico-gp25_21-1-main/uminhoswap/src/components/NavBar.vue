<template>
  <div class="wrapper">
    <nav id="nav">
      <span class="menu-button" @click="openNav">☰</span>
      <h2>Uminho Swap</h2>
      <div class="nav-items">
        <div v-if="userType === 'director'" class="notification-bell" @click="toggleNotifications">
          🔔
          <span v-if="unreadCount > 0" class="notification-badge">{{ unreadCount }}</span>
          <div v-if="showNotifications" class="notification-dropdown">
            <div class="notification-header">Últimos Pedidos</div>
            <div v-if="loading" class="notification-loading">Carregando...</div>
            <div v-else>
              <div v-for="request in latestRequests" :key="request.id" class="notification-item">
                <div class="request-type">{{ request.type === 'shift' ? 'Turno' : 'Sala' }}</div>
                <div class="request-name">{{ request.studentName }}</div>
              </div>
              <div v-if="latestRequests.length === 0" class="notification-empty">
                Sem pedidos recentes
              </div>
            </div>
          </div>
        </div>
        <router-link v-if="$route.path !== '/login'" to="/login">Logout</router-link>
      </div>
    </nav>

    <div id="sideNav" class="sidenav">
      <a href="javascript:void(0)" class="closebtn" @click="closeNav">&times;</a>
      <template v-if="userType === 'student'">
        <router-link :to="`/state/000/${userId}/horario`">Consultar horário</router-link>
        <router-link :to="`/state/000/${userId}/turn-change-request`">Alterar horário</router-link>
        <router-link :to="`/state/000/${userId}/view-request-state`">Consultar pedidos</router-link>
      </template>
      <template v-else-if="userType === 'director'">
        <router-link :to="`/state/001/${userId}/conflitos`">Ver Conflitos</router-link>
        <router-link :to="`/state/001/${userId}/turn-change-request-list`">Pedidos de Turno</router-link>
        <router-link :to="`/state/001/${userId}/requests`">Pedidos de Sala</router-link>
        <router-link :to="`/state/001/1`">Notificações</router-link>
      </template>
    </div>
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router';
import { computed, ref, watch, onMounted } from 'vue';

const route = useRoute();
const userId = ref(null);
const showNotifications = ref(false);
const latestRequests = ref([]);
const loading = ref(false);
const unreadCount = ref(0);

watch(() => route.params.id, (newId) => {
  if (newId) {
    userId.value = newId;
  }
}, { immediate: true });

const userType = computed(() => {
  if (route.path.includes('/state/000')) return 'student';
  if (route.path.includes('/state/001')) return 'director';
  return null;
});

function openNav() {
  document.getElementById("sideNav").style.width = "250px";
}

function closeNav() {
  document.getElementById("sideNav").style.width = "0";
}

const toggleNotifications = () => {
  showNotifications.value = !showNotifications.value;
  if (showNotifications.value) {
    fetchLatestRequests();
    unreadCount.value = 0;
  }
};

const fetchUserName = async (userId, role) => {
  try {
    const res = await fetch(`http://localhost:3000/${role}s/${userId}`);
    const user = await res.json();
    return user.name || 'Desconhecido';
  } catch {
    return 'Desconhecido';
  }
};

const attachUserName = async (request) => {
  if (request.studentId) {
    const name = await fetchUserName(request.studentId, 'student');
    return { ...request, studentName: name };
  } else if (request.teacherId) {
    const name = await fetchUserName(request.teacherId, 'teacher');
    return { ...request, studentName: name };
  }
  return { ...request, studentName: 'Desconhecido' };
};

const fetchLatestRequests = async () => {
  loading.value = true;
  try {
    const [shiftRes, classroomRes] = await Promise.all([
      fetch(`http://localhost:3000/shiftRequests?response=pending&_sort=createdAt&_order=desc`),
      fetch(`http://localhost:3000/classroomRequests?response=pending&_sort=createdAt&_order=desc`)
    ]);

    let shiftRequests = await shiftRes.json();
    let classroomRequests = await classroomRes.json();

    shiftRequests = await Promise.all(
        shiftRequests.map(async (r) => {
          const withName = await attachUserName(r);
          return { ...withName, type: 'shift' };
        })
    );

    classroomRequests = await Promise.all(
        classroomRequests.map(async (r) => {
          const withName = await attachUserName(r);
          return { ...withName, type: 'classroom' };
        })
    );

    latestRequests.value = [...shiftRequests, ...classroomRequests].slice(0, 5);
  } catch (error) {
    console.error('Error fetching requests:', error);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchLatestRequests();
  setInterval(fetchLatestRequests, 30000);
});
</script>

<style scoped>
.nav-items {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 1rem;
}

.notification-bell {
  position: relative;
  cursor: pointer;
  font-size: 1.5rem;
  padding: 0.5rem;
}

.notification-badge {
  position: absolute;
  top: -5px;
  right: -5px;
  background-color: #ff4757;
  color: white;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 0.75rem;
}

.notification-dropdown {
  position: absolute;
  right: 0;
  top: 100%;
  width: 300px;
  background: white;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  z-index: 1000;
  max-height: 400px;
  overflow-y: auto;
}

.notification-header {
  padding: 10px;
  font-weight: bold;
  border-bottom: 1px solid #eee;
  background: #f8f8f8;
}

.notification-item {
  padding: 10px;
  border-bottom: 1px solid #eee;
  cursor: pointer;
  transition: background 0.2s;
}

.notification-item:hover {
  background: #f5f5f5;
}

.request-type {
  font-weight: bold;
  color: #C15B5B;
}

.request-name {
  margin: 5px 0;
}

.request-time {
  font-size: 0.8rem;
  color: #666;
}

.notification-loading,
.notification-empty {
  padding: 15px;
  text-align: center;
  color: #666;
}

/* Keep your existing styles */
.nav-items a {
  color: black;
  text-decoration: none;
}

.nav-items a:hover {
  color: #555;
}

.wrapper {
  position: relative;
  height: 100%;
}

#nav {
  background-color: #C15B5B;
  padding: 0.5rem 1rem;
  color: black;
  font-weight: bold;
  font-size: 1rem;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  gap: 1rem;
}

.menu-button {
  font-size: 1.5rem;
  background: transparent;
  border: none;
  cursor: pointer;
}

.sidenav {
  height: 100%;
  width: 0;
  position: fixed;
  z-index: 1;
  top: 0;
  left: 0;
  background-color: #111;
  overflow-x: hidden;
  transition: 0.5s;
  padding-top: 60px;
}

.sidenav a {
  padding: 8px 8px 8px 32px;
  text-decoration: none;
  font-size: 20px;
  color: #818181;
  display: block;
  transition: 0.3s;
}

.sidenav a:hover {
  color: #f1f1f1;
}

.sidenav .closebtn {
  position: absolute;
  top: 0;
  right: 25px;
  font-size: 36px;
}
/* Novo estilo para a saudação */
.user-info {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.welcome-message {
  font-weight: normal;
  font-size: 0.9rem;
  color: #333;
}

/* Ajustar espaçamento dos items */
.nav-items {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 1.5rem;
}
</style>