import { Component, EventEmitter, Output, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormControl } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatTooltipModule } from '@angular/material/tooltip';

import { Observable, Subscription, startWith, map, debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-owner-contact-manager',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatAutocompleteModule,
    MatTooltipModule
  ],
  templateUrl: './owner-contact-manager.html',
  styleUrls: ['./owner-contact-manager.css']
})
export class OwnerContactManager implements OnInit, OnDestroy {
  @Input() availableOwnerContacts: string[] = [];
  @Output() ownerContactFilterUpdated = new EventEmitter<string>();
  @Output() getResourcesTriggered = new EventEmitter<void>();

  ownerContactCtrl = new FormControl('');
  filteredOwnerContacts$: Observable<string[]>;

  activeOwnerContact: string = '';

  private subscriptions: Subscription = new Subscription();

  constructor() {
    this.filteredOwnerContacts$ = this.ownerContactCtrl.valueChanges.pipe(
      startWith(''),
      debounceTime(300),
      distinctUntilChanged(),
      map(value => this._filter(value || ''))
    );
  }

  ngOnInit(): void {
    const storedOwnerContact = localStorage.getItem('activeOwnerContactFilter');
    if (storedOwnerContact) {
      this.activeOwnerContact = storedOwnerContact;
      this.ownerContactCtrl.setValue(storedOwnerContact);
      this.ownerContactFilterUpdated.emit(storedOwnerContact);
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  onUpdateOwnerContact(): void {
    const newContact = this.ownerContactCtrl.value?.trim() || '';
    this.activeOwnerContact = newContact;
    localStorage.setItem('activeOwnerContactFilter', newContact);
    this.ownerContactFilterUpdated.emit(newContact);
  }

  onGetResources(): void {
    this.onUpdateOwnerContact();
    this.getResourcesTriggered.emit();
  }

  private _filter(value: string): string[] {
    const filterValue = value.toLowerCase();
    return this.availableOwnerContacts.filter(contact => contact.toLowerCase().includes(filterValue));
  }
}
