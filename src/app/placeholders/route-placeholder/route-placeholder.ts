import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-route-placeholder',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="placeholder-content">
      <p>Content will load here soon...</p>
    </div>
  `,
  styles: [`
    .placeholder-content {
      padding: 50px;
      text-align: center;
      color: #666;
      font-style: italic;
      border: 1px dashed #ccc;
      margin-top: 30px;
      border-radius: 8px;
      background-color: #f9f9f9;
    }
  `]
})
export class RoutePlaceholder { }
