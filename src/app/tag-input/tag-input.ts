import { Component, EventEmitter, Output, Input, OnInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormControl } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule, MatChipInputEvent } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatTooltipModule } from '@angular/material/tooltip';

import { Observable } from 'rxjs';

@Component({
  selector: 'app-tag-input',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatTooltipModule
  ],
  templateUrl: './tag-input.html',
  styleUrls: ['./tag-input.css']
})
export class TagInput implements OnInit {
  @Output() tagsChanged = new EventEmitter<string[]>();
  
  @Input() allAvailableTags: string[] = [];
  @Input() tagFormControl!: FormControl;
  @Input() filteredAutocompleteTags!: Observable<string[]>;

  selectedTags: string[] = [];

  @ViewChild('tagInput') tagInput!: ElementRef<HTMLInputElement>;

  constructor() { }

  ngOnInit(): void { }

  add(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();
    if (value && !this.selectedTags.includes(value.toLowerCase())) {
      this.selectedTags.push(value.toLowerCase());
      this.tagsChanged.emit(this.selectedTags);
    }
    this.clearInputField();
  }

  remove(tag: string): void {
    const index = this.selectedTags.indexOf(tag);
    if (index >= 0) {
      this.selectedTags.splice(index, 1);
      this.tagsChanged.emit(this.selectedTags);
    }
  }

  selected(event: MatAutocompleteSelectedEvent): void {
    const selectedValue = event.option.viewValue;
    if (!this.selectedTags.includes(selectedValue.toLowerCase())) {
      this.selectedTags.push(selectedValue.toLowerCase());
      this.tagsChanged.emit(this.selectedTags);
    }
    this.clearInputField();
  }

  private clearInputField(): void {
    this.tagFormControl.setValue(null);
    if (this.tagInput) {
      this.tagInput.nativeElement.value = '';
    }
  }
}
