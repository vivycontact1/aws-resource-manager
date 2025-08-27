import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';

import { PreferenceService } from '../services/preference.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-credentials-persistence-toggle',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatSlideToggleModule,
    MatTooltipModule
  ],
  templateUrl: './credentials-persistence-toggle.html',
  styleUrls: ['./credentials-persistence-toggle.css']
})
export class CredentialsPersistenceToggle implements OnInit {
  saveCredentialsToLocalStorage$: Observable<boolean>;

  constructor(private preferenceService: PreferenceService) {
    this.saveCredentialsToLocalStorage$ = this.preferenceService.saveCredentialsToLocalStorage$;
  }

  ngOnInit(): void { }

  onToggleChange(event: any): void {
    this.preferenceService.setSaveCredentialsPreference(event.checked);
  }
}
