import { Routes } from '@angular/router';
import { BlogComponent } from './components/blog/blog.component';
import { UsersComponent } from './components/users/users.component';
import { ThemesComponent } from './components/themes/themes.component';
import { AuthComponent } from './components/auth/auth.component';
import { ImageComponent } from './components/image/image.component';
import { Load1Component } from './components/load1/load1.component';
import { Load2Component } from './components/load2/load2.component';
import { DinKompComponent } from './components/din-komp/din-komp.component';
import { RegistrationComponent } from './components/registration/registration.component';
import { Area1 } from './components/area1/area1';
import { PageExComponent } from './components/page-ex/page-ex.component';
import { TimePageComponent } from './components/time-page/time-page.component';
import { ReportsListComponent } from './components/reports-list/reports-list.component';

export const routes: Routes = [
  { path: 'blog', component: BlogComponent },
  { path: 'users', component: UsersComponent },
  { path: 'themes', component: ThemesComponent },
  { path: 'auth', component: AuthComponent },
  { path: 'registration', component: RegistrationComponent },
  { path: 'image', component: ImageComponent },
  { path: 'load1', component: Load1Component },
  { path: 'load2', component: Load2Component },
  { path: 'din-komp', component: DinKompComponent },
  { path: 'area1', component: Area1 },
  { path: 'page-ex', component: PageExComponent },
  { path: 'time-page', component: TimePageComponent },
  { path: 'reports', component: ReportsListComponent },
  { path: '', redirectTo: '/auth', pathMatch: 'full' },
];
