import { Routes } from '@angular/router';
import { Home } from './home/home';
import { Docs } from './docs/docs';
import { ResourceManager } from './resource-manager/resource-manager';
import { RoutePlaceholder } from './placeholders/route-placeholder/route-placeholder';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  { path: 'home', component: Home },
  { path: 'resources', component: ResourceManager },
  { path: 'docs', component: Docs },
  { path: '**', redirectTo: '/home' }
];
