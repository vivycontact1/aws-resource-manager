import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormControl } from '@angular/forms';

import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatTooltipModule } from '@angular/material/tooltip';

import { AwsResource, ResourceService, AwsCredentials } from '../services/resource.service';
import { PreferenceService } from '../services/preference.service';

import { AwsCredentials as AwsCredentialsComp } from '../aws-credentials/aws-credentials';
import { CredentialsPersistenceToggle } from '../credentials-persistence-toggle/credentials-persistence-toggle';
import { OwnerContactManager } from '../owner-contact-manager/owner-contact-manager';
import { GlobalSearch } from '../global-search/global-search';
import { ResourceList } from '../resource-list/resource-list';
import { TagInput } from '../tag-input/tag-input';

import { BehaviorSubject, combineLatest, Observable, Subscription } from 'rxjs';
import { map, debounceTime, distinctUntilChanged, startWith, tap } from 'rxjs/operators';
import dayjs from 'dayjs';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-resource-manager',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatSlideToggleModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatTooltipModule,
    AwsCredentialsComp,
    CredentialsPersistenceToggle,
    OwnerContactManager,
    GlobalSearch,
    ResourceList,
    TagInput
  ],
  templateUrl: './resource-manager.html',
  styleUrls: ['./resource-manager.css']
})
export class ResourceManager implements OnInit, OnDestroy {
  title = 'AWS Tagged Resource Manager';
  private allResources$$ = new BehaviorSubject<AwsResource[]>([]);
  allResources$ = this.allResources$$.asObservable();
  filteredResources$!: Observable<AwsResource[]>;
  private selectedTags$$ = new BehaviorSubject<string[]>([]);
  public selectedTags: string[] = [];
  showCredentialInput: boolean = true;
  appErrorMessage: string | null = null;
  allAvailableTags: string[] = [];
  tagCtrl = new FormControl('');
  filteredAutocompleteTags: Observable<string[]> = new Observable();
  availableOwnerContacts: string[] = [];
  private ownerContactFilterInternalCtrl = new FormControl('');
  private globalSearchInternalCtrl = new FormControl('');
  private preferenceSubscription!: Subscription;

  constructor(
    public resourceService: ResourceService,
    private preferenceService: PreferenceService
  ) {
    this.filteredAutocompleteTags = this.tagCtrl.valueChanges.pipe(
      startWith(''),
      debounceTime(300),
      distinctUntilChanged(),
      map(tag => this._filterAvailableTags(tag || ''))
    );
  }

  ngOnInit(): void {
    console.log('ResourceManager: ngOnInit started.');
    this.preferenceSubscription = this.preferenceService.saveCredentialsToLocalStorage$.subscribe(
      (savePreference: boolean) => {
        console.log('ResourceManager: Persistence preference changed to', savePreference);
        if (savePreference) {
          this.loadCredentialsAndFetch();
        } else {
          this.clearStoredCredentials();
          this.showCredentialInput = true;
          this.appErrorMessage = 'Credential saving disabled. Please upload your credentials file.';
          this.allResources$$.next([]);
        }
      }
    );
    if (this.preferenceService.getCurrentPreference()) {
      console.log('ResourceManager: Initial check for existing credentials (persistence enabled).');
      this.loadCredentialsAndFetch();
    } else {
      console.log('ResourceManager: Initial check, persistence disabled or no credentials found.');
      this.showCredentialInput = true;
    }
    this.filteredResources$ = combineLatest([
      this.allResources$$,
      this.selectedTags$$,
      this.ownerContactFilterInternalCtrl.valueChanges.pipe(startWith(''), debounceTime(300), distinctUntilChanged()),
      this.globalSearchInternalCtrl.valueChanges.pipe(startWith(''), debounceTime(300), distinctUntilChanged())
    ]).pipe(
      tap(([resources, selectedTags, ownerContactFilterInput, globalSearchInput]) => {
        console.log('--- filteredResources$ Pipeline Emitting ---');
        console.log('  Resources Count:', resources.length);
        console.log('  Selected Tags:', selectedTags);
        console.log('  Owner Contact Filter Input:', ownerContactFilterInput);
        console.log('  Global Search Input:', globalSearchInput);
      }),
      map(([resources, selectedTags, ownerContactFilterInput, globalSearchInput]) => {
        let currentFilteredResources = resources;
        if (selectedTags.length > 0) {
          currentFilteredResources = currentFilteredResources.filter(resource => {
            return selectedTags.every(selectedTag =>
              resource.Tags.some((resourceTag: { Key: string; Value: string; }) =>
                resourceTag.Key.toLowerCase().includes(selectedTag.toLowerCase()) ||
                resourceTag.Value.toLowerCase().includes(selectedTag.toLowerCase())
              )
            );
          });
        }
        if (ownerContactFilterInput && ownerContactFilterInput.trim()) {
          const filterValue = ownerContactFilterInput.trim().toLowerCase();
          currentFilteredResources = currentFilteredResources.filter(resource =>
            resource.OwnerContact?.toLowerCase().includes(filterValue)
          );
        }
        if (globalSearchInput && globalSearchInput.trim()) {
          const searchLower = globalSearchInput.trim().toLowerCase();
          currentFilteredResources = currentFilteredResources.filter(resource =>
            resource.Name?.toLowerCase().includes(searchLower) ||
            resource.ResourceARN.toLowerCase().includes(searchLower)
          );
        }
        return currentFilteredResources.sort((a, b) => {
          const nameA = a.Name || '';
          const nameB = b.Name || '';
          return nameA.localeCompare(nameB);
        });
      })
    );
    console.log('ResourceManager: ngOnInit finished, filteredResources$ pipeline initialized.');
  }

  ngOnDestroy(): void {
    if (this.preferenceSubscription) {
      this.preferenceSubscription.unsubscribe();
    }
    this.allResources$$.unsubscribe();
    this.selectedTags$$.unsubscribe();
  }

  loadCredentialsAndFetch(): void {
    console.log('ResourceManager: Attempting to load credentials and fetch resources...');
    const storedAccessKeyId = localStorage.getItem('awsAccessKeyId');
    const storedSecretAccessKey = localStorage.getItem('awsSecretAccessKey');
    const storedSessionToken = localStorage.getItem('awsSessionToken');
    const storedTokenExpirationStr = localStorage.getItem('awsTokenExpiration');
    const storedRegion = localStorage.getItem('awsRegion');
    if (storedAccessKeyId && storedSecretAccessKey && storedSessionToken && storedTokenExpirationStr && storedRegion) {
      const storedTokenExpiration = dayjs(storedTokenExpirationStr);
      const currentTime = dayjs();
      const minimumValidTime = dayjs().add(2, 'minute');
      if (storedTokenExpiration.isAfter(minimumValidTime)) {
        console.log('ResourceManager: Stored credentials found and are valid.');
        const credentials: AwsCredentials = {
          accessKeyId: storedAccessKeyId,
          secretAccessKey: storedSecretAccessKey,
          sessionToken: storedSessionToken,
          tokenExpiration: storedTokenExpiration.toDate()
        };
        this.resourceService.configureAws(credentials, storedRegion);
        this.showCredentialInput = false;
        this.appErrorMessage = null;
        this.fetchResources();
      } else {
        console.log('ResourceManager: Stored credentials expired or nearing expiration.');
        this.clearStoredCredentials();
        this.showCredentialInput = true;
        this.appErrorMessage = 'Your AWS credentials have expired or are about to expire. Please upload a new credentials file.';
      }
    } else {
      console.log('ResourceManager: No stored credentials found.');
      this.showCredentialInput = true;
      this.appErrorMessage = null;
    }
  }

  onCredentialsParsed(credentials: AwsCredentials): void {
    console.log('ResourceManager: Credentials parsed successfully from upload.');
    const currentRegion = localStorage.getItem('awsRegion') || 'us-east-1';
    if (this.preferenceService.getCurrentPreference()) {
      this.saveCredentials(credentials);
    }
    this.resourceService.configureAws(credentials, currentRegion);
    this.showCredentialInput = false;
    this.appErrorMessage = null;
    this.fetchResources();
  }

  private saveCredentials(credentials: AwsCredentials): void {
    localStorage.setItem('awsAccessKeyId', credentials.accessKeyId);
    localStorage.setItem('awsSecretAccessKey', credentials.secretAccessKey);
    localStorage.setItem('awsSessionToken', credentials.sessionToken);
    localStorage.setItem('awsTokenExpiration', credentials.tokenExpiration.toISOString());
    console.log('Credentials saved to localStorage.');
  }

  private clearStoredCredentials(): void {
    localStorage.removeItem('awsAccessKeyId');
    localStorage.removeItem('awsSecretAccessKey');
    localStorage.removeItem('awsSessionToken');
    localStorage.removeItem('awsTokenExpiration');
    this.resourceService.configureAws({
      accessKeyId: '', secretAccessKey: '', sessionToken: '', tokenExpiration: new Date(0)
    }, '');
    console.log('Credentials cleared from localStorage.');
  }

  fetchResources(): void {
    console.log('ResourceManager: fetchResources called.');
    if (this.resourceService.isAwsConfigured() || environment.useMockApiData) {
      this.appErrorMessage = null;
      this.resourceService.getAllAwsResources().subscribe({
        next: (resources: AwsResource[]) => {
          console.log('ResourceManager: Resources received from service:', resources.length);
          this.allResources$$.next(resources);
          this.updateAllAvailableTags(resources);
          this.updateAvailableOwnerContacts(resources);
        },
        error: (error: Error) => {
          console.error('ResourceManager: Error fetching resources:', error);
          this.allResources$$.next([]);
          if (error.message === 'CredentialsExpiredOrInvalid') {
            this.clearStoredCredentials();
            this.showCredentialInput = true;
            this.appErrorMessage = 'Your AWS credentials have expired or are invalid. Please upload a new credentials file.';
          } else {
            this.appErrorMessage = `Failed to load resources: ${error.message || 'Unknown error'}. Please check your credentials and region.`;
          }
        }
      });
    } else {
      console.log('ResourceManager: AWS SDK not configured, showing credentials input.');
      this.showCredentialInput = true;
      this.appErrorMessage = 'AWS SDK not configured. Please provide credentials.';
    }
  }

  onTagsChanged(tags: string[]): void {
    console.log('ResourceManager: Tags changed:', tags);
    this.selectedTags = tags;
    this.selectedTags$$.next(tags);
  }

  onOwnerContactFilterUpdated(ownerContact: string): void {
    console.log('ResourceManager: Owner Contact filter updated to:', ownerContact);
    this.ownerContactFilterInternalCtrl.setValue(ownerContact);
  }

  onGetResourcesTriggered(): void {
    console.log('ResourceManager: Get Resources triggered.');
    this.fetchResources();
  }

  onGlobalSearchTermChanged(searchTerm: string): void {
    console.log('ResourceManager: Global search term changed to:', searchTerm);
    this.globalSearchInternalCtrl.setValue(searchTerm);
  }

  private updateAllAvailableTags(resources: AwsResource[]): void {
    const uniqueTags = new Set<string>();
    resources.forEach((resource: AwsResource) => {
      resource.Tags.forEach((tag: { Key: string; Value: string; }) => {
        uniqueTags.add(tag.Key.toLowerCase());
        uniqueTags.add(tag.Value.toLowerCase());
      });
    });
    this.allAvailableTags = Array.from(uniqueTags).sort();
    console.log('ResourceManager: Available tags updated:', this.allAvailableTags.length);
  }

  private updateAvailableOwnerContacts(resources: AwsResource[]): void {
    const uniqueOwnerContacts = new Set<string>();
    resources.forEach((resource: AwsResource) => {
      if (resource.OwnerContact) {
        uniqueOwnerContacts.add(resource.OwnerContact.toLowerCase());
      }
    });
    this.availableOwnerContacts = Array.from(uniqueOwnerContacts).sort();
    console.log('ResourceManager: Available owner contacts updated:', this.availableOwnerContacts.length);
  }

  private _filterAvailableTags(value: string): string[] {
    const filterValue = value.toLowerCase();
    return this.allAvailableTags.filter(tag =>
      tag.toLowerCase().includes(filterValue) && !this.selectedTags.includes(tag)
    );
  }
}
