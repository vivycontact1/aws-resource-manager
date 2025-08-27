import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PreferenceService {
  private _saveCredentialsToLocalStorage$$ = new BehaviorSubject<boolean>(this.getInitialPreference());
  saveCredentialsToLocalStorage$: Observable<boolean> = this._saveCredentialsToLocalStorage$$.asObservable();

  constructor() { }

  private getInitialPreference(): boolean {
    const storedPref = localStorage.getItem('saveCredentialsPreference');
    return storedPref === null ? true : (storedPref === 'true');
  }

  setSaveCredentialsPreference(value: boolean): void {
    localStorage.setItem('saveCredentialsPreference', String(value));
    this._saveCredentialsToLocalStorage$$.next(value);
  }

  getCurrentPreference(): boolean {
    return this._saveCredentialsToLocalStorage$$.getValue();
  }
}
