import { Injectable } from '@angular/core';
import { Observable, from, map, catchError, of, throwError } from 'rxjs';
import { expand, reduce, delay, tap } from 'rxjs/operators';
import AWS from 'aws-sdk';
import { environment } from '../../environments/environment';

export interface AwsResource {
  ResourceARN: string;
  Tags: { Key: string; Value: string; }[];
  ResourceType: string;
  Name?: string;
  OwnerContact?: string;
}

export interface AwsCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken: string;
  tokenExpiration: Date;
}

@Injectable({
  providedIn: 'root'
})
export class ResourceService {
  private awsConfigured = false;
  
  constructor() { }

  configureAws(credentials: AwsCredentials, region: string): void {
    AWS.config.update({
      accessKeyId: credentials.accessKeyId,
      secretAccessKey: credentials.secretAccessKey,
      sessionToken: credentials.sessionToken,
      region: region
    });
    this.awsConfigured = true;
    console.log('AWS SDK configured successfully with temporary credentials for region:', region);
  }

  isAwsConfigured(): boolean {
    return this.awsConfigured;
  }

  getAllAwsResources(): Observable<AwsResource[]> {
    if (environment.useMockApiData) {
      console.log('Using mock AWS API data...');
      return this.getMockAwsResources().pipe(delay(500));
    }

    if (!this.awsConfigured) {
      return throwError(() => new Error('AWS SDK not configured. Credentials missing or expired.'));
    }

    const resourcegroupstaggingapi = new AWS.ResourceGroupsTaggingAPI();

    const fetchAwsResourcesPage = (token?: string) => {
      const params: AWS.ResourceGroupsTaggingAPI.GetResourcesInput = {
        PaginationToken: token,
        ResourcesPerPage: 100
      };
      return from(resourcegroupstaggingapi.getResources(params).promise()).pipe(
        catchError(error => {
          console.error('Error fetching AWS resources page:', error);
          if (error.code === 'ExpiredToken' || error.code === 'AccessDenied' || error.message.includes('InvalidClientTokenId') || error.message.includes('SignatureDoesNotMatch')) {
            return throwError(() => new Error('CredentialsExpiredOrInvalid'));
          }
          return throwError(() => new Error(`Failed to fetch AWS resources: ${error.message || error}`));
        })
      );
    };

    return fetchAwsResourcesPage().pipe(
      expand(response =>
        response.PaginationToken ? fetchAwsResourcesPage(response.PaginationToken) : of()
      ),
      reduce((acc: AwsResource[], response) => {
        const pageResources = response.ResourceTagMappingList!.map(resource => {
          const nameTag = resource.Tags?.find(tag => tag.Key.toLowerCase() === 'name');
          const resourceName = nameTag ? nameTag.Value : resource.ResourceARN!.split('/').pop() || resource.ResourceARN!;

          const ownerContactTag = resource.Tags?.find(tag => tag.Key.toLowerCase() === 'ownercontact');
          const ownerContact = ownerContactTag ? ownerContactTag.Value : undefined;

          return {
            ResourceARN: resource.ResourceARN!,
            Tags: resource.Tags || [],
            ResourceType: resource.ResourceARN!.split(':')[2],
            Name: resourceName,
            OwnerContact: ownerContact
          };
        });
        return acc.concat(pageResources);
      }, []),
      tap(finalResources => console.log(`Fetched ${finalResources.length} AWS resources.`))
    );
  }

  private getMockAwsResources(): Observable<AwsResource[]> {
    const mockResources: AwsResource[] = [
      {
        ResourceARN: 'arn:aws:ec2:us-east-1:123456789012:instance/i-0abcdef1234567890',
        Tags: [{ Key: 'Name', Value: 'Webserver-Blue-01' }, { Key: 'OwnerContact', Value: 'alice@example.com' }, { Key: 'Environment', Value: 'Dev' }],
        ResourceType: 'ec2',
        Name: 'Webserver-Blue-01',
        OwnerContact: 'alice@example.com'
      },
      {
        ResourceARN: 'arn:aws:s3:::my-secure-bucket-blue-data',
        Tags: [{ Key: 'Name', Value: 'Secure-Data-Bucket' }, { Key: 'OwnerContact', Value: 'bob@example.com' }, { Key: 'DataClassification', Value: 'Confidential' }],
        ResourceType: 's3',
        Name: 'Secure-Data-Bucket',
        OwnerContact: 'bob@example.com'
      },
      {
        ResourceARN: 'arn:aws:lambda:us-east-1:123456789012:function:BlueProcessorFunction',
        Tags: [{ Key: 'Name', Value: 'BlueProcessorFunction' }, { Key: 'OwnerContact', Value: 'charlie@example.com' }, { Key: 'CostCenter', Value: 'C123' }],
        ResourceType: 'lambda',
        Name: 'BlueProcessorFunction',
        OwnerContact: 'charlie@example.com'
      },
      {
        ResourceARN: 'arn:aws:dynamodb:us-east-1:123456789012:table/AppTable-Green',
        Tags: [{ Key: 'Name', Value: 'AppTable-Green' }, { Key: 'OwnerContact', Value: 'alice@example.com' }, { Key: 'Env', Value: 'Prod' }],
        ResourceType: 'dynamodb',
        Name: 'AppTable-Green',
        OwnerContact: 'alice@example.com'
      },
      {
        ResourceARN: 'arn:aws:ec2:us-west-2:987654321098:instance/i-1234567890abcdef0',
        Tags: [{ Key: 'Name', Value: 'DB-Server-Red' }, { Key: 'OwnerContact', Value: 'bob@example.com' }],
        ResourceType: 'ec2',
        Name: 'DB-Server-Red',
        OwnerContact: 'bob@example.com'
      },
      {
        ResourceARN: 'arn:aws:s3:::internal-logs-storage',
        Tags: [{ Key: 'Name', Value: 'Internal-Logs' }, { Key: 'OwnerContact', Value: 'charlie@example.com' }, { Key: 'LogType', Value: 'Audit' }],
        ResourceType: 's3',
        Name: 'Internal-Logs',
        OwnerContact: 'charlie@example.com'
      },
      {
        ResourceARN: 'arn:aws:ec2:us-east-1:111222333444:instance/i-0987654321fedcba0',
        Tags: [{ Key: 'Name', Value: 'Another-Blue-App-02' }, { Key: 'OwnerContact', Value: 'diana@example.com' }, { Key: 'Project', Value: 'X' }],
        ResourceType: 'ec2',
        Name: 'Another-Blue-App-02',
        OwnerContact: 'diana@example.com'
      },
      {
        ResourceARN: 'arn:aws:rds:us-east-1:123456789012:db/my-sql-db',
        Tags: [{ Key: 'Name', Value: 'MySQL-Database-Prod' }, { Key: 'OwnerContact', Value: 'alice@example.com' }, { Key: 'Project', Value: 'CoreApp' }],
        ResourceType: 'rds',
        Name: 'MySQL-Database-Prod',
        OwnerContact: 'alice@example.com'
      },
      {
        ResourceARN: 'arn:aws:ec2:us-east-1:123456789012:security-group/sg-0123456789abcdef0',
        Tags: [{ Key: 'Name', Value: 'SG-Web-Access' }, { Key: 'OwnerContact', Value: 'diana@example.com' }],
        ResourceType: 'ec2',
        Name: 'SG-Web-Access',
        OwnerContact: 'diana@example.com'
      }
    ];
    return of(mockResources);
  }
}
