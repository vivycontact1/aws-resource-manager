import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';

interface DocLink {
  title: string;
  url: string;
  description?: string;
}

@Component({
  selector: 'app-docs',
  standalone: true,
  imports: [CommonModule, HttpClientModule],
  templateUrl: './docs.html',
  styleUrls: ['./docs.css']
})
export class Docs implements OnInit {
  docLinks$: Observable<DocLink[]>;
  errorMessage: string | null = null;

  constructor(private http: HttpClient) {
    this.docLinks$ = of([]);
  }

  ngOnInit(): void {
    this.fetchDocLinks();
  }

  fetchDocLinks(): void {
    const mockDocLinks: DocLink[] = [
      { title: 'AWS Documentation', url: 'https://docs.aws.amazon.com/', description: 'Official AWS documentation portal.' },
      { title: 'Internal Wiki - Best Practices', url: 'https://internal.wiki.example.com/best-practices', description: 'Our team\'s best practices and guidelines.' },
      { title: 'AWS Service Health Dashboard', url: 'https://status.aws.amazon.com/', description: 'Check the current health status of AWS services.' },
      { title: 'Tech Blog', url: 'https://www.example.com/tech/', description: 'Insights from our internal technology team.' }
    ];

    if (environment.useMockApiData) {
      this.docLinks$ = of(mockDocLinks);
    } else {
      this.docLinks$ = of(mockDocLinks);
    }
  }
}
