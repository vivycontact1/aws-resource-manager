import { Component, EventEmitter, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { AwsCredentials as AwsCredentialsInterface } from '../services/resource.service';
import dayjs from 'dayjs';

@Component({
  selector: 'app-aws-credentials',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './aws-credentials.html',
  styleUrls: ['./aws-credentials.css']
})
export class AwsCredentials implements OnInit {
  @Output() credentialsParsed = new EventEmitter<AwsCredentialsInterface>();

  credentialsForm!: FormGroup;
  regions: string[] = [
    'us-east-1', 'us-east-2', 'us-west-1', 'us-west-2',
    'eu-west-1', 'eu-central-1', 'ap-southeast-1', 'ap-northeast-1',
    'ap-south-1', 'ca-central-1', 'sa-east-1',
  ];
  selectedFile: File | null = null;
  errorMessage: string | null = null;

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.credentialsForm = this.fb.group({
      region: [localStorage.getItem('awsRegion') || 'us-east-1', Validators.required]
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
      this.errorMessage = null;
    } else {
      this.selectedFile = null;
    }
  }

  onSubmit(): void {
    if (!this.selectedFile) {
      this.errorMessage = 'Please select a credentials file.';
      return;
    }
    if (this.credentialsForm.invalid) {
      this.errorMessage = 'Please select an AWS region.';
      return;
    }

    this.errorMessage = null;
    const reader = new FileReader();

    reader.onload = (e: any) => {
      try {
        const fileContent = e.target.result;
        const parsedCreds = this.parseCredentialsFile(fileContent);

        if (
          parsedCreds &&
          parsedCreds.aws_access_key_id &&
          parsedCreds.aws_secret_access_key &&
          parsedCreds.aws_session_token &&
          parsedCreds.token_expiration
        ) {
          const expirationDate = dayjs(parsedCreds.token_expiration);
          if (!expirationDate.isValid()) {
            this.errorMessage = 'Invalid token_expiration format in credentials file.';
            return;
          }

          this.credentialsParsed.emit({
            accessKeyId: parsedCreds.aws_access_key_id,
            secretAccessKey: parsedCreds.aws_secret_access_key,
            sessionToken: parsedCreds.aws_session_token,
            tokenExpiration: expirationDate.toDate()
          });
          localStorage.setItem('awsRegion', this.credentialsForm.get('region')?.value);
        } else {
          this.errorMessage = 'Invalid credentials file format. Missing access key, secret key, session token, or expiration.';
        }
      } catch (error: any) {
        this.errorMessage = `Error processing file: ${error.message || error}`;
        console.error('Error reading/parsing credentials file:', error);
      }
    };

    reader.onerror = (error) => {
      this.errorMessage = `Failed to read file: ${reader.error?.message || 'Unknown error'}`;
      console.error('FileReader error:', error);
    };

    reader.readAsText(this.selectedFile);
  }

  private parseCredentialsFile(content: string): any {
    const lines = content.split('\n');
    const credentials: any = {};
    let currentProfile: string | null = null;

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine.startsWith('[') && trimmedLine.endsWith(']')) {
        currentProfile = trimmedLine.substring(1, trimmedLine.length - 1);
        if (currentProfile && (currentProfile.toLowerCase() === 'default' || Object.keys(credentials).length === 0)) {
            credentials.profileUsed = currentProfile;
        } else {
            currentProfile = null;
        }
      } else if (currentProfile && trimmedLine) {
        const parts = trimmedLine.split('=');
        if (parts.length === 2) {
          const key = parts[0].trim();
          const value = parts[1].trim();

          if (key === 'aws_access_key_id') {
            credentials.aws_access_key_id = value;
          } else if (key === 'aws_secret_access_key') {
            credentials.aws_secret_access_key = value;
          } else if (key === 'aws_session_token') {
            credentials.aws_session_token = value;
          } else if (key === 'token_expiration') {
            credentials.token_expiration = value;
          }
        }
      }
    }
    return credentials;
  }
}
