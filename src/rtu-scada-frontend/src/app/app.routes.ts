import { Routes } from '@angular/router';
import { ConstructorAppRootComponent } from '../sub-apps/contrustor-app/constructor-app-root/constructor-app-root.component';
import { CompiledAppRootComponent } from '../sub-apps/compiled-app/compiled-app-root/compiled-app-root.component';
import { HomeComponent } from '../sub-apps/contrustor-app/home/home.component';
import { ProjectComponent } from '../sub-apps/contrustor-app/project/project.component';
import { ProjectSettingsModalComponent } from '../sub-apps/contrustor-app/project/settings/project-settings-modal.component';
import { SettingsComponent } from '../sub-apps/contrustor-app/settings/settings.component';
import { DocumentationComponent } from '../sub-apps/contrustor-app/documentation/documentation.component';
import { CompiledHomeComponent } from '../sub-apps/compiled-app/home/home.component';
import { CompiledWorkersListComponent } from '../sub-apps/compiled-app/workers/workers-list/workers-list.component';
import { CompiledWorkerDetailComponent } from '../sub-apps/compiled-app/workers/worker-detail.component';
import { CompiledScenariosComponent } from '../sub-apps/compiled-app/scenarios/scenarios.component';
import { CompiledControlComponent } from '../sub-apps/compiled-app/control/control.component';
import { CompiledDebugComponent } from '../sub-apps/compiled-app/debug/debug.component';
import { CompiledInterfacesComponent } from '../sub-apps/compiled-app/interfaces/interfaces.component';
import { CompiledSettingsComponent } from '../sub-apps/compiled-app/settings/settings.component';

export const routes: Routes = [
  {
    path: 'constructor',
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'home',
      },
      {
        path: '',
        component: ConstructorAppRootComponent,
        children: [
          {
            path: 'home',
            component: HomeComponent,
          },
          {
            path: 'settings',
            component: SettingsComponent,
          },
          {
            path: 'documentation',
            component: DocumentationComponent,
          },
        ],
      },
      {
        path: 'project/:projectId',
        component: ProjectComponent,
        children: [
          {
            path: 'settings',
            component: ProjectSettingsModalComponent,
          },
        ],
      },
    ],
  },
  {
    path: 'compile',
    component: CompiledAppRootComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'home',
      },
      {
        path: 'home',
        component: CompiledHomeComponent,
      },
      {
        path: 'workers',
        component: CompiledWorkersListComponent,
      },
      {
        path: 'workers/:id',
        component: CompiledWorkerDetailComponent,
      },
      {
        path: 'scenarios',
        component: CompiledScenariosComponent,
      },
      {
        path: 'control',
        component: CompiledControlComponent,
      },
      {
        path: 'debug',
        component: CompiledDebugComponent,
      },
      {
        path: 'interfaces',
        component: CompiledInterfacesComponent,
      },
      {
        path: 'settings',
        component: CompiledSettingsComponent,
      },
    ],
  },
  {
    path: 'compiled',
    redirectTo: 'compile',
  },
  {
    path: '**',
    redirectTo: 'constructor/home',
  },
];
