import { createRouter, createWebHistory } from 'vue-router';
import LoginPage from "./pages/LoginPage.vue";
import NotFoundPage from "./pages/NotFoundPage.vue";
import AlunoUserPage from "./pages/AlunoUserPage.vue";
import DiretorUserPage from "./pages/DiretorUserPage.vue";
import ProfUserPage from "./pages/ProfUserPage.vue";
import DirectorConflictsPage from "./pages/DirectorConflictsPage.vue";
import HorarioPage from "./pages/HorarioPage.vue";
import TurnChangeRequest from "./pages/TurnChangeRequest.vue";
import ViewRequestState  from "./pages/ViewRequestState.vue";
import PedReqRoomPage from "./pages/PedReqRoom.vue";
import ChangeRoomPage from "./pages/ChangeRoomPage.vue";
import TurnChangeRequestListPage from "./pages/TurnChangeRequestListPage.vue";
import ChargeTurnPage from "./pages/ChargeTurnPage.vue";
import ConflictResolve  from "@/pages/ConflictResolve.vue";
const router = createRouter({
  history: createWebHistory(),
  routes: [
      //Initial Pages
    { path : "/" , redirect : "/login" },
    { path : "/login" , component : LoginPage },
    { path : "/state/000/:id" , component : AlunoUserPage },
    { path : "/state/001/:id" , component : DiretorUserPage },
    { path : "/state/002/:id" , component : ProfUserPage },
    //Conflicts
    { path : "/state/001/:id/conflitos", component: DirectorConflictsPage },
    { path : "/state/001/:id/conflitos/:studentId", component: ConflictResolve },


    { path : "/:notFound(.*)*" , component : NotFoundPage },
    //EstudanteHorario
    { path : "/state/000/:id/horario" , component : HorarioPage },
    { path: "/state/000/:id/turn-change-request", component: TurnChangeRequest },
      //TurnChangeRequest
    { path : "/state/001/:id/requests" , component : PedReqRoomPage },
    { path : "/state/001/:id/requests/change-room/:teacherId+:requestId", component: ChangeRoomPage },
    //TurnChangeRequestList
    { path : "/state/001/:id/turn-change-request-list" , component : TurnChangeRequestListPage },
    { path : "/state/001/:id/turn-change-request-list/charge-turn/:studentId+:courseId" , component : ChargeTurnPage },
    //TurnChangeRequest
    { path : "/state/000/:id/view-request-state", component: ViewRequestState},
  ]
});

export default router;