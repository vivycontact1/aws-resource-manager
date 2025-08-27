import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTooltipModule } from '@angular/material/tooltip';

import { AwsResource } from '../services/resource.service';

@Component({
  selector: 'app-resource-list',
  standalone: true,
  imports: [
    CommonModule,
    MatTooltipModule
  ],
  templateUrl: './resource-list.html',
  styleUrls: ['./resource-list.css']
})
export class ResourceList {
  @Input() resources: AwsResource[] | null = null;
}
